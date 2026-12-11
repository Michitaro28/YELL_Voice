import type { CompiledContent, Effect } from '@/schemas/content';
import { EngineError, readVar, writeVar } from './conditions';
import type { SupportPlan, WorldState } from './types';

/** 効果を適用する文脈。actor は選択した人物（システム・フォールバックでは undefined）。 */
export type EffectContext = { actor?: string; event?: string };

function nextSeq(s: WorldState) {
  s.seqCounter += 1;
  return s.seqCounter;
}

/**
 * 予約。同じイベントがすでに予約済みなら重複させない。
 * ただし、より早い日の予約が来たら前倒しする（遅い予約に吸収されて期限を過ぎないように）。
 */
export function scheduleEvent(s: WorldState, content: CompiledContent, event: string, day: number, priority?: number) {
  const ev = content.events[event];
  if (!ev) throw new EngineError(`unknown event ${event}`);
  const pending = s.pendingEvents.find((p) => p.event === event);
  if (pending) {
    if (day < pending.day) pending.day = day;
    return;
  }
  if (ev.once && (s.firedEvents[event] ?? 0) > 0) return;
  s.pendingEvents.push({ event, day, priority: priority ?? ev.priority, seq: nextSeq(s) });
}

/** 状態を直接変更する。呼び出し側で複製してから使い、例外時は複製を捨てる（原子性）。 */
export function applyEffect(s: WorldState, content: CompiledContent, e: Effect, ctx: EffectContext = {}): void {
  const day = s.day;
  switch (e.op) {
    case 'set_flag':
      if (!s.flags.includes(e.key)) s.flags.push(e.key);
      return;
    case 'clear_flag':
      s.flags = s.flags.filter((f) => f !== e.key);
      return;
    case 'add_var':
      writeVar(s, e.var, Math.max(e.min ?? -Infinity, readVar(s, e.var) + e.delta));
      return;
    case 'schedule':
      scheduleEvent(s, content, e.event, day + e.delay_days, e.priority);
      return;
    case 'know': {
      const exists = s.knowledge.some((k) => k.person === e.person && k.fact === e.fact && k.source === e.source);
      if (!exists) s.knowledge.push({ person: e.person, fact: e.fact, source: e.source, from: e.from, day });
      // 資源について知らされた人は、その時点の状態も知る。
      const r = s.resources.find((x) => x.id === e.fact);
      if (r && !r.knownBy.includes(e.person)) r.knownBy.push(e.person);
      return;
    }
    case 'trust': {
      let r = s.relationships.find((x) => x.from === e.from && x.to === e.to);
      if (!r) {
        r = { from: e.from, to: e.to, trust: 0, contacts: 0 };
        s.relationships.push(r);
      }
      r.trust = Math.max(0, Math.min(5, r.trust + e.delta));
      r.contacts += 1;
      return;
    }
    case 'aspiration': {
      let a = s.aspirations.find((x) => x.id === e.id);
      if (!a) {
        if (!e.owner || !e.text) throw new EngineError(`aspiration ${e.id} の新規作成には owner と text が必要`);
        a = { id: e.id, owner: e.owner, text: e.text, status: e.status, history: [] };
        s.aspirations.push(a);
        // 本人は自分の希望を知っている
        s.knowledge.push({ person: e.owner, fact: e.id, source: 'self', day });
      }
      a.status = e.status;
      a.history.push({ day, status: e.status });
      return;
    }
    case 'voice':
      s.voiceRecords.push({
        seq: nextSeq(s),
        day,
        event: ctx.event,
        aspiration: e.aspiration,
        by: e.by,
        to: e.to,
        method: e.method,
        content: e.content,
        received: e.received,
        interpretations: [],
      });
      return;
    case 'interpret': {
      // 自分が直接受け取った表明があればそれに、なければ（伝聞で知った場合）最新の表明に解釈を付ける。
      const rev = [...s.voiceRecords].reverse().filter((x) => x.aspiration === e.aspiration && x.method !== 'none');
      const v = rev.find((x) => x.to === e.by) ?? rev[0];
      if (!v) throw new EngineError(`interpret: ${e.aspiration} の表明記録がない`);
      v.interpretations.push({ by: e.by, text: e.text, rewritten: e.rewritten, day });
      return;
    }
    case 'decision':
      s.decisions.push({
        seq: nextSeq(s),
        day,
        event: ctx.event,
        aspiration: e.aspiration,
        by: e.by,
        outcome: e.outcome,
        considered: e.considered,
        reason: e.reason,
        feedback: e.feedback,
        reviewPath: e.review_path,
      });
      return;
    case 'plan': {
      let p = s.supportPlans.find((x) => x.aspiration === e.aspiration);
      if (e.action === 'create') {
        if (!p) {
          if (!e.owner) throw new EngineError('plan create には owner が必要');
          p = {
            aspiration: e.aspiration,
            owner: e.owner,
            status: 'active',
            consent: e.consent ?? 'not_asked',
            steps: [],
            createdDay: day,
            sharedViews: {},
          };
          s.supportPlans.push(p);
        } else if (p.status === 'suspended') {
          p.status = 'active';
        }
        if (e.step) p.steps.push({ text: e.step, done: false, day });
        informPlan(s, p, e.inform, day);
        return;
      }
      if (!p) throw new EngineError(`plan ${e.action}: 支援計画がない`);
      if (e.action === 'add_step' && e.step) p.steps.push({ text: e.step, done: false, day });
      if (e.action === 'complete_step') {
        const st = p.steps.find((x) => x.text === e.step);
        if (st) st.done = true;
      }
      if (e.action === 'suspend') p.status = 'suspended';
      if (e.action === 'resume') p.status = 'active';
      if (e.action === 'consent' && e.consent) p.consent = e.consent;
      const inform = [...e.inform];
      // 同意を確認されたのは希望の本人なので、その時点の計画を知る。
      if (e.action === 'consent') {
        const owner = s.aspirations.find((a) => a.id === e.aspiration)?.owner;
        if (owner) inform.push(owner);
      }
      informPlan(s, p, inform, day);
      return;
    }
    case 'share':
      s.shares.push({ day, from: e.from, to: e.to, fact: e.fact, purpose: e.purpose, consent: e.consent, exception: e.exception });
      return;
    case 'rights':
      s.rightsRecords.push({ day, article: e.article, status: e.status, note: e.note });
      return;
    case 'resource': {
      // 状態が変わったことを知るのは、行動した本人と知らされた人だけ。
      const knownBy = [...new Set([...(ctx.actor ? [ctx.actor] : []), ...e.inform])];
      const r = s.resources.find((x) => x.id === e.resource);
      if (r) {
        r.status = e.status;
        r.day = day;
        r.knownBy = knownBy;
      } else s.resources.push({ id: e.resource, status: e.status, day, knownBy });
      return;
    }
    case 'end':
      s.ended = true;
      return;
  }
}

function informPlan(s: WorldState, p: SupportPlan, people: readonly string[], day: number) {
  for (const person of people) {
    if (person === p.owner || !s.people[person]) continue;
    p.sharedViews[person] = {
      status: p.status,
      consent: p.consent,
      steps: p.steps.map((x) => ({ text: x.text, done: x.done })),
      day,
    };
  }
}
