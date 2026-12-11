/**
 * 視点別 projection。UI は必ずここを通して状態を表示する（設計書 §6）。
 * 世界の事実と「その人が知っていること」を分け、隠しパラメータ（traits 等）は出さない。
 */
import type { CompiledContent, KnowledgeSource, Role } from '@/schemas/content';
import { trustOf } from './conditions';
import { dayToDate, renderText } from './text';
import type { WorldState } from './types';

export const SOURCE_LABEL: Record<KnowledgeSource, string> = {
  self: '自分のこと',
  observation: '見て気づいた',
  statement: '本人から聞いた',
  hearsay: '人から聞いた',
  inference: '推測',
};

export const ROLE_LABEL: Record<Role, string> = {
  child: '子ども',
  caregiver: '親・養育者',
  supporter: '支援者',
};

export type ProjectedLogEntry = {
  seq: number;
  day: number;
  date: string;
  text: string;
  event: string;
  choice: string | null;
  /** この出来事で行動した人。自分なら mine。相手の行動なら名前（誰の返事かを示す）。 */
  mine: boolean;
  actorRole: Role | null;
  actorName: string | null;
};

export type RoleView = {
  role: Role;
  me: { name: string; hours: number; weeklyHours: number };
  date: string;
  day: number;
  /** 家計は世帯のメンバーにだけ見える。 */
  money: number | null;
  log: ProjectedLogEntry[];
  /** 自分が知っている事実（出所つき）。 */
  knowledge: { fact: string; text: string; source: string }[];
  /** 自分が把握している希望。子ども本人は自分の希望、他者は「伝えられた／推測した」内容のみ。 */
  aspirations: { id: string; text: string; status?: string; how: string }[];
  /** 自分から見た相手との近さ（自分の気持ちなので本人に見せてよい）。 */
  relations: { name: string; text: string; level: number }[];
  plan: { status: string; consent: string; steps: { text: string; done: boolean }[] } | null;
  resources: { name: string; status: string }[];
};

const ASP_STATUS_LABEL: Record<string, string> = {
  forming: 'まだ形になりかけ',
  formed: 'はっきりしてきた',
  held: 'いまは胸にしまっている',
  changed: '変わった',
  withdrawn: 'やめた',
  realized: '実現した',
  continuing: 'これからも続けたい',
};

function trustText(t: number) {
  if (t >= 4) return 'とても話しやすい';
  if (t >= 3) return '話しやすい';
  if (t >= 2) return 'ふつう';
  if (t >= 1) return '少し話しにくい';
  return 'まだよく知らない';
}

const RESOURCE_STATUS_LABEL: Record<string, string> = {
  known: '知っている',
  open: '受付中（枠あり）',
  applied: '申込済み',
  used: '利用した',
  full: '枠が埋まっていた',
  unavailable: '利用できない',
};

export function projectFor(content: CompiledContent, s: WorldState, role: Role): RoleView {
  const meP = Object.values(s.people).find((p) => p.role === role);
  if (!meP) throw new Error(`no person for ${role}`);
  const me = meP.id;
  const household = Object.values(s.households)[0];

  const log = s.history
    .filter((h) => h.texts[role])
    .map((h) => {
      const actorP = h.actor === 'system' ? undefined : Object.values(s.people).find((p) => p.role === h.actor);
      return {
        seq: h.seq,
        day: h.day,
        date: dayToDate(content, h.day),
        text: h.texts[role]!,
        event: h.event,
        choice: h.choice,
        mine: h.actor === role,
        actorRole: h.actor === 'system' ? null : h.actor,
        actorName: actorP ? renderText(actorP.name, s, content) : null,
      };
    });

  const knowledge = s.knowledge
    .filter((k) => k.person === me && k.source !== 'self' && content.scenario.facts[k.fact] && !isAspiration(s, k.fact))
    .map((k) => ({ fact: k.fact, text: content.scenario.facts[k.fact]!, source: SOURCE_LABEL[k.source] }));

  const aspirations: RoleView['aspirations'] = [];
  for (const a of s.aspirations) {
    if (a.owner === me) {
      aspirations.push({ id: a.id, text: a.text, status: ASP_STATUS_LABEL[a.status], how: '自分の希望' });
      continue;
    }
    const known = s.knowledge.filter((k) => k.person === me && k.fact === a.id);
    if (known.length === 0) continue;
    // 他者には「本人の内面」ではなく、自分が受け取った内容と自分の解釈だけを見せる。
    const myInterp = s.voiceRecords
      .filter((v) => v.aspiration === a.id)
      .flatMap((v) => v.interpretations)
      .filter((i) => i.by === me)
      .at(-1);
    const heard = s.voiceRecords.filter((v) => v.aspiration === a.id && v.to === me && v.received).at(-1);
    const text = myInterp?.text ?? heard?.content ?? content.scenario.facts[a.id] ?? '';
    aspirations.push({ id: a.id, text, how: known.map((k) => SOURCE_LABEL[k.source]).join('・') });
  }

  const relations = s.relationships
    .filter((r) => r.from === me)
    .map((r) => ({ name: renderText(s.people[r.to]?.name ?? r.to, s, content), text: trustText(trustOf(s, me, r.to)), level: trustOf(s, me, r.to) }));

  // 支援計画: 所有者は最新の状態、それ以外の人は「知らされた時点の写し」だけを見る。
  const ownPlan = s.supportPlans.find((p) => p.owner === me);
  const shared = ownPlan ? undefined : s.supportPlans.map((p) => p.sharedViews[me]).find((v) => v !== undefined);
  const planView = ownPlan ?? shared;

  // 資源: 存在を知っていても、状態は自分が見聞きした場合にだけわかる。
  const resources: RoleView['resources'] = [];
  for (const id of new Set(s.knowledge.filter((k) => k.person === me && content.resources[k.fact]).map((k) => k.fact))) {
    const r = s.resources.find((x) => x.id === id);
    const status = r && r.knownBy.includes(me) ? (RESOURCE_STATUS_LABEL[r.status] ?? r.status) : '知っている';
    resources.push({ name: content.resources[id]!.name, status });
  }

  return {
    role,
    me: { name: renderText(meP.name, s, content), hours: meP.hours, weeklyHours: meP.weeklyHours },
    date: dayToDate(content, s.day),
    day: s.day,
    money: household && household.members.includes(me) && role !== 'child' ? household.money : null,
    log,
    knowledge,
    aspirations,
    relations,
    plan: planView
      ? {
          status: planView.status === 'active' ? '進行中' : '止まっている',
          consent: { granted: '本人の同意あり', refused: '本人は同意していない', not_asked: '同意を確認していない' }[planView.consent],
          steps: planView.steps.map((x) => ({ text: x.text, done: x.done })),
        }
      : null,
    resources,
  };
}

function isAspiration(s: WorldState, fact: string) {
  return s.aspirations.some((a) => a.id === fact);
}

export type PremiseItem = {
  id: string;
  icon: 'family' | 'town' | 'day' | 'night' | 'money' | 'heart' | 'clock' | 'hand';
  text: string;
  /** 世界生成で決まった前提の出やすさ（ゲーム上の仮定）。固定の前提は null。 */
  odds: string | null;
};

/**
 * この夏の前提（本人が選んだものではない初期条件）。その視点の本文がある項目だけを返す。
 * 生成結果（generated）そのものは出さず、内容側で視点ごとに書かれた文だけを見せる。
 */
export function premiseFor(content: CompiledContent, s: WorldState, role: Role): PremiseItem[] {
  const out: PremiseItem[] = [];
  for (const p of content.scenario.premise) {
    const text = p.text[role];
    if (!text) continue;
    if (p.when && s.generated[p.when.key] !== p.when.value) continue;
    let odds: string | null = null;
    if (p.when) {
      const g = content.scenario.generation.find((x) => x.key === p.when!.key);
      const opt = g?.options.find((o) => o.value === p.when!.value);
      if (g && opt) odds = oddsText(opt.weight / g.options.reduce((a, o) => a + o.weight, 0));
    }
    out.push({ id: p.id, icon: p.icon, text: renderText(text, s, content), odds });
  }
  return out;
}

/** 確率を「3回に1回」のような言い方にする（10回以内で表せないときは「およそ n 割」）。 */
export function oddsText(p: number): string {
  for (let d = 2; d <= 10; d++) {
    const n = Math.round(p * d);
    if (n > 0 && Math.abs(n / d - p) < 1e-9) return `${d}回に${n}回`;
  }
  return `およそ${Math.round(p * 10)}割`;
}
