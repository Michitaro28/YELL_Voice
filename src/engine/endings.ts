/**
 * 複合エピローグと振り返り（設計書 §13）。単一の勝敗やスコアにしない。
 */
import type { CompiledContent, EndingTheme, Role } from '@/schemas/content';
import { deciderOf, evalCondition } from './conditions';

import { computeSummary, type Summary } from './summary';
import { childName, dayToDate, renderText } from './text';
import type { WorldState } from './types';

export type Epilogue = {
  themes: { id: string; title: string; text: string; reflection: string }[];
  /** 意見の尊重（過程）と希望の実現（結果）は別々に示す。 */
  voiceLine: string;
  realizationLine: string;
  summary: Summary;
};

export function pickThemes(content: CompiledContent, s: WorldState): EndingTheme[] {
  const matched = content.endings.filter((t) => !t.fallback && evalCondition(t.when, s, content));
  const out = matched.length > 0 ? matched : content.endings.filter((t) => t.fallback);
  return [...out].sort((a, b) => a.order - b.order);
}

export function buildEpilogue(content: CompiledContent, s: WorldState, role: Role): Epilogue {
  const summary = computeSummary(s, content.scenario.focus_aspiration, deciderOf(content));
  const themes = pickThemes(content, s).map((t) => ({
    id: t.id,
    title: t.title,
    text: renderText(t.text[role], s, content),
    reflection: renderText(t.reflection, s, content),
  }));
  const name = childName(content, s);
  const w = content.scenario.work;
  const voiceLine = summary.voice_respected
    ? `${name}の声は、届き、考慮され、結果や理由が本人に返された。`
    : !summary.expressed
      ? `${name}の希望は、言葉になって誰かに届く前にとどまった。`
      : !summary.received
        ? `${name}の声は、受け止められなかった。`
        : summary.consent_bypassed
          ? `${name}の声は伝わったが、本人の知らないところで話が進んだ。`
          : summary.rewritten
            ? `${name}の声は、別の希望に置きかえて受け取られた。`
            : !summary.considered
              ? `${name}の声は届いたが、十分に考慮されなかった。`
              : '考慮はされたが、その結果や理由は本人に十分に返されなかった。';
  const realizationLine = renderText(
    summary.realized ? w.realized_line : summary.alternative_found ? w.alternative_line : w.not_realized_line,
    s,
    content,
  );
  return { themes, voiceLine, realizationLine, summary };
}

export type Reflection = {
  turningPoints: { date: string; text: string; actor: string; reasons: string[] }[];
  whoKnew: { person: string; items: string[] }[];
  barriers: string[];
};

const ACTOR_LABEL: Record<string, string> = { child: '子ども', caregiver: '親・養育者', supporter: '支援者', system: '環境' };

const REASON_LABEL: Record<string, string> = {
  test_override: 'テスト指定',
  system_rule: '制度・状況のルール',
  default: '特になし',
};

export function buildReflection(content: CompiledContent, s: WorldState): Reflection {
  const turningPoints = s.history
    .filter((h) => h.tags.includes('turning'))
    .map((h) => {
      const ev = content.events[h.event];
      const choice = ev?.choices.find((c) => c.id === h.choice);
      return {
        date: dayToDate(content, h.day),
        text: `${ev?.title ?? h.event}：${choice ? renderText(choice.label, s, content) : '（選べる行動がなかった）'}`,
        actor: `${ACTOR_LABEL[h.actor]}${h.actorKind === 'player' ? '（あなた）' : ''}`,
        reasons: h.reasons.map((r) => REASON_LABEL[r] ?? r),
      };
    });

  const asp = content.scenario.focus_aspiration;
  const whoKnew = Object.values(s.people).map((p) => {
    const ks = s.knowledge.filter((k) => k.person === p.id);
    const items = ks
      .filter((k) => k.fact === asp || content.scenario.facts[k.fact])
      .map((k) => {
        const fact = k.fact === asp ? renderText(content.scenario.work.hope_label, s, content) : content.scenario.facts[k.fact];
        const src = { self: '本人', observation: '観察', statement: '本人の言葉', hearsay: '伝聞', inference: '推測' }[k.source];
        return `${fact}（${src}・${dayToDate(content, k.day)}）`;
      });
    return { person: renderText(p.name, s, content), items };
  });

  const summary = computeSummary(s, asp, deciderOf(content));
  const barriers: string[] = [];
  if (!summary.expressed) barriers.push('話せる機会や、話してもよいと思える関係がまだ十分でなかった。');
  if (summary.dismissed) barriers.push('「無理」という結論だけが返され、理由や別の方法が話し合われなかった。');
  if (summary.rewritten) barriers.push('希望が、大人の考える別の希望に置きかえられた。');
  if (summary.promise_dropped) barriers.push('「調べておく」という約束が、忙しさの中で実行されなかった。');
  if (summary.plan_suspended) barriers.push('支援者の時間が足りず、支援が途中で止まった。');
  if (summary.resource_shortage) barriers.push('使える制度の枠が足りなかった（本人の選択とは関係のない障壁）。');
  if (summary.consent_bypassed) barriers.push('本人の同意を確かめないまま、情報が共有された。');
  if (s.flags.includes('missed')) barriers.push('申込締切までに、必要な手続きが間に合わなかった。');
  if (summary.change_not_respected) barriers.push('希望が変わったことが、すぐには受け止められなかった。');
  if (barriers.length === 0) barriers.push('大きな障壁は記録されていない。ただし、これは一つのタイムラインにすぎない。');

  

  return { turningPoints, whoKnew, barriers };
}
