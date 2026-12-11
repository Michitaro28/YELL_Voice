/**
 * 純粋な状態遷移。React から独立。乱数は seed からのキー付き導出、時刻は整数日。
 * 処理順（設計書 §10）: 条件評価 → 候補抽出 → 重み付き選択 → 視点別表示 →
 * 選択肢の再検証 → 原子的な状態更新 → 遅延登録 → 履歴。
 */
import type { Choice, CompiledContent, GameEvent, Role, VarPath } from '@/schemas/content';
import { ROLES } from '@/schemas/content';
import { EngineError, evalAll, evalCondition, readVar, writeVar, type EngineOptions } from './conditions';
import { applyEffect, scheduleEvent } from './effects';
import { keyedRandom, weightedPick } from './rng';
import { formatMoney, renderText, seasonOf } from './text';
import { SCHEMA_VERSION, type AwaitingChoice, type HistoryEntry, type WorldState } from './types';

export { EngineError, type EngineOptions };

/** プレイヤーの選んだ選択肢が、いまは選べない（再検証で不可）ことを表す。内容の不具合とは区別する。 */
export class ChoiceUnavailableError extends EngineError {}

const MAX_STEPS_PER_ADVANCE = 500;
const MAX_TOTAL_STEPS = 5000;

export type NewGameParams = { seed: string; role: Role };

export function createGame(content: CompiledContent, params: NewGameParams, opts: EngineOptions = {}): WorldState {
  const sc = content.scenario;
  const player = sc.people.find((p) => p.role === params.role);
  if (!player) throw new EngineError(`role ${params.role} の人物がいない`);

  const s: WorldState = {
    schemaVersion: SCHEMA_VERSION,
    contentVersion: content.contentVersion,
    scenarioId: sc.id,
    seed: params.seed,
    day: 0,
    rngState: null,
    generated: {},
    playerId: player.id,
    role: params.role,
    people: Object.fromEntries(
      sc.people.map((p) => [
        p.id,
        {
          id: p.id,
          role: p.role,
          name: p.name,
          age: p.age,
          description: p.description,
          weeklyHours: p.weekly_hours,
          hours: p.weekly_hours,
          traits: { ...p.traits },
        },
      ]),
    ),
    households: { h_main: { id: 'h_main', money: sc.household.money, members: [...sc.household.members] } },
    relationships: sc.relationships.map((r) => ({ from: r.from, to: r.to, trust: r.trust, contacts: 0, note: r.note })),
    knowledge: sc.initial_knowledge.map((k) => ({ ...k, day: 0 })),
    aspirations: [],
    voiceRecords: [],
    decisions: [],
    supportPlans: [],
    shares: [],
    rightsRecords: [],
    resources: [],
    flags: [...sc.initial_flags],
    pendingEvents: [],
    firedEvents: {},
    history: [],
    choiceLog: [],
    awaiting: null,
    ended: false,
    seqCounter: 0,
    stepCount: 0,
  };

  // 世界生成: 条件付きの抽選（暫定値は game_assumption としてシナリオに明記）。
  for (const g of sc.generation) {
    const opt = weightedPick(
      g.options.map((o) => ({ item: o, weight: o.weight })),
      keyedRandom(params.seed, `gen:${g.key}`),
    );
    s.generated[g.key] = opt.value;
    if (g.person && g.trait) {
      const p = s.people[g.person];
      if (!p) throw new EngineError(`generation: unknown person ${g.person}`);
      p.traits[g.trait] = opt.value;
    }
    for (const [path, v] of Object.entries(opt.vars) as [VarPath, number][]) {
      // weekly_hours は「毎週の時間」なので、初週の残り時間も同じ値から始める。hours は今週分だけ。
      writeVar(s, path, v);
      if (path.endsWith('.weekly_hours')) writeVar(s, path.replace(/weekly_hours$/, 'hours') as VarPath, v);
    }
    for (const f of opt.flags) if (!s.flags.includes(f)) s.flags.push(f);
  }

  for (const ie of sc.initial_events) scheduleEvent(s, content, ie.event, ie.day, ie.priority);
  return advance(content, s, opts);
}

function clone(s: WorldState): WorldState {
  return structuredClone(s);
}

function resolveNarrative(ev: GameEvent, role: Role, s: WorldState, content: CompiledContent, opts: EngineOptions) {
  const n = ev.narrative[role];
  if (n === undefined) return undefined;
  if (typeof n === 'string') return n;
  const v = n.find((x) => !x.when || evalCondition(x.when, s, content, opts));
  return v?.text;
}

type ChoiceAvailability = { choice: Choice; visible: boolean; available: boolean; reason?: string };

export function evaluateChoices(
  ev: GameEvent,
  actor: Role | 'system',
  s: WorldState,
  content: CompiledContent,
  opts: EngineOptions = {},
): ChoiceAvailability[] {
  return ev.choices.map((choice) => {
    if (!evalAll(choice.conditions, s, content, opts)) {
      return {
        choice,
        visible: choice.unavailable_text !== undefined,
        available: false,
        reason: choice.unavailable_text,
      };
    }
    for (const c of choice.costs) {
      const have = readVar(s, c.var);
      if (have < c.amount) {
        return { choice, visible: true, available: false, reason: costReason(content, c.var, c.amount, have, actor) };
      }
    }
    return { choice, visible: true, available: true };
  });
}

function costReason(content: CompiledContent, path: string, need: number, have: number, _actor: Role | 'system') {
  if (path === 'household.money')
    return `お金が足りない（必要 ${formatMoney(content, need)}／この${seasonOf(content)}に使えるお金の残り ${formatMoney(content, have)}）`;
  return `時間が足りない（必要 ${need}時間／今週の残り ${have}時間）`;
}

function popNext(s: WorldState) {
  if (s.pendingEvents.length === 0) return undefined;
  // 同日イベント: 日 → 優先度（高い順）→ イベントID → 予約順。安定した順序で処理する。
  s.pendingEvents.sort((a, b) => a.day - b.day || b.priority - a.priority || a.event.localeCompare(b.event) || a.seq - b.seq);
  return s.pendingEvents.shift();
}

function moveTo(s: WorldState, day: number) {
  if (day < s.day) day = s.day; // 過去日への予約は当日に処理（消失させない）
  const weekBefore = Math.floor(s.day / 7);
  const weekAfter = Math.floor(day / 7);
  if (weekAfter > weekBefore) {
    for (const p of Object.values(s.people)) p.hours = p.weeklyHours;
  }
  s.day = day;
}

/** プレイヤーの選択が必要になるか、終了するまで進める。 */
export function advance(content: CompiledContent, input: WorldState, opts: EngineOptions = {}): WorldState {
  if (input.ended || input.awaiting) return input;
  const s = clone(input);
  for (let i = 0; i < MAX_STEPS_PER_ADVANCE; i++) {
    s.stepCount += 1;
    if (s.stepCount > MAX_TOTAL_STEPS) throw new EngineError('ステップ数の上限を超えました（無限連鎖の疑い）');
    const next = popNext(s);
    if (!next || next.day > content.scenario.end_day) {
      s.ended = true;
      return s;
    }
    moveTo(s, next.day);
    const ev = content.events[next.event];
    if (!ev) throw new EngineError(`unknown event ${next.event}`);
    if (ev.once && (s.firedEvents[ev.id] ?? 0) > 0) continue;
    if (!evalAll(ev.conditions, s, content, opts)) continue;
    s.firedEvents[ev.id] = (s.firedEvents[ev.id] ?? 0) + 1;

    const evaluated = evaluateChoices(ev, ev.actor, s, content, opts);
    const available = evaluated.filter((c) => c.available);

    if (available.length === 0) {
      applyFallback(content, s, ev, opts);
    } else if (ev.actor === s.role) {
      const text = resolveNarrative(ev, s.role, s, content, opts);
      const awaiting: AwaitingChoice = {
        event: ev.id,
        day: s.day,
        text: text ? renderText(text, s, content) : '',
        choices: evaluated
          .filter((c) => c.visible)
          .map((c) => ({ id: c.choice.id, label: renderText(c.choice.label, s, content), available: c.available, reason: c.reason })),
        forced: ev.forced,
      };
      s.awaiting = awaiting;
      return s;
    } else {
      const { choice, reasons } = pickNonPlayer(ev, available.map((c) => c.choice), s, content, opts);
      applyChoice(content, s, ev, choice, ev.actor === 'system' ? 'system' : 'npc', reasons, opts);
    }
    if (s.ended) return s;
  }
  throw new EngineError('1回の進行で処理できるイベント数を超えました');
}

function pickNonPlayer(ev: GameEvent, available: Choice[], s: WorldState, content: CompiledContent, opts: EngineOptions) {
  const forced = opts.npc?.(ev.id, ev.actor, available.map((c) => c.id));
  if (forced !== undefined) {
    const c = available.find((x) => x.id === forced);
    if (!c) throw new EngineError(`npc override: ${ev.id} で ${forced} は選べない`);
    return { choice: c, reasons: ['test_override'] };
  }
  if (ev.actor === 'system') {
    // システムイベントは条件を満たす最初の選択肢（分岐表）
    return { choice: available[0]!, reasons: ['system_rule'] };
  }
  const weighted = available.map((c) => {
    let w = c.npc?.weight ?? 1;
    const reasons = [c.npc?.reason ?? 'default'];
    for (const m of c.npc?.modifiers ?? []) {
      if (evalCondition(m.when, s, content, opts)) {
        w *= m.factor;
        reasons.push(m.reason);
      }
    }
    return { item: { choice: c, reasons }, weight: w };
  });
  return weightedPick(weighted, keyedRandom(s.seed, `npc:${ev.id}:${s.firedEvents[ev.id]}:${ev.actor}`));
}

function applyFallback(content: CompiledContent, s: WorldState, ev: GameEvent, _opts: EngineOptions) {
  const work = clone(s);
  for (const e of ev.fallback?.effects ?? []) applyEffect(work, content, e, { event: ev.id });
  Object.assign(s, work);
  const texts: Partial<Record<Role, string>> = {};
  for (const r of ROLES) {
    const t = ev.fallback?.text[r];
    if (t) texts[r] = renderText(t, s, content);
  }
  pushHistory(s, ev, null, 'system', texts, ['no_available_choice']);
}

function applyChoice(
  content: CompiledContent,
  s: WorldState,
  ev: GameEvent,
  choice: Choice,
  actorKind: HistoryEntry['actorKind'],
  reasons: string[],
  opts: EngineOptions,
) {
  // 表示用の本文は状態更新の前に確定する（その時点で見えていたもの）。
  const before: Partial<Record<Role, string>> = {};
  for (const r of ROLES) {
    const t = resolveNarrative(ev, r, s, content, opts);
    if (t) before[r] = renderText(t, s, content);
  }

  // 原子的な更新: 複製に適用し、失敗したら元の状態は変わらない。
  const work = clone(s);
  const actor = ev.actor === 'system' ? undefined : Object.values(s.people).find((p) => p.role === ev.actor)?.id;
  for (const c of choice.costs) applyEffect(work, content, { op: 'add_var', var: c.var, delta: -c.amount });
  for (const e of choice.effects) applyEffect(work, content, e, { actor, event: ev.id });
  Object.assign(s, work);

  const texts: Partial<Record<Role, string>> = {};
  for (const r of ROLES) {
    const parts: string[] = [];
    if (before[r]) parts.push(before[r]!);
    const after = r === ev.actor ? choice.result : choice.observed[r];
    if (after) parts.push(renderText(after, s, content));
    if (r === ev.actor && actorKind === 'player') parts.splice(parts.length - (after ? 1 : 0), 0, `▶ ${renderText(choice.label, s, content)}`);
    if (parts.length > 0) texts[r] = parts.join('\n\n');
  }
  pushHistory(s, ev, choice.id, actorKind, texts, reasons);
}

function pushHistory(
  s: WorldState,
  ev: GameEvent,
  choiceId: string | null,
  actorKind: HistoryEntry['actorKind'],
  texts: Partial<Record<Role, string>>,
  reasons: string[],
) {
  s.seqCounter += 1;
  s.history.push({
    seq: s.seqCounter,
    day: s.day,
    event: ev.id,
    choice: choiceId,
    actor: ev.actor,
    actorKind,
    texts,
    reasons,
    rightsArticles: ev.rights_articles,
    tags: ev.tags,
  });
}

/** プレイヤーの選択。選択肢をその場で再検証してから適用する。 */
export function choose(content: CompiledContent, input: WorldState, choiceId: string, opts: EngineOptions = {}): WorldState {
  if (!input.awaiting) throw new EngineError('選択待ちではありません');
  const ev = content.events[input.awaiting.event];
  if (!ev) throw new EngineError('unknown event');
  const s = clone(input);
  const evaluated = evaluateChoices(ev, ev.actor, s, content, opts);
  const target = evaluated.find((c) => c.choice.id === choiceId);
  if (!target || !target.available) throw new ChoiceUnavailableError(`選べない選択肢です: ${choiceId}`);
  s.awaiting = null;
  applyChoice(content, s, ev, target.choice, 'player', [], opts);
  s.choiceLog.push(choiceId);
  if (s.ended) return s;
  return advance(content, s, opts);
}

/** seed・視点・選択列から再現する（セーブの復元・検証に使う）。 */
export function replay(
  content: CompiledContent,
  params: NewGameParams & { choices: readonly string[] },
  opts: EngineOptions = {},
): WorldState {
  let s = createGame(content, params, opts);
  for (const c of params.choices) {
    if (s.ended) throw new EngineError('終了後の選択が含まれています');
    s = choose(content, s, c, opts);
  }
  return s;
}
