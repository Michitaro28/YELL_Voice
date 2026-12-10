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

export type ProjectedLogEntry = { seq: number; day: number; date: string; text: string; event: string };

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
  relations: { name: string; text: string }[];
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
    .map((h) => ({ seq: h.seq, day: h.day, date: dayToDate(content, h.day), text: h.texts[role]!, event: h.event }));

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
    .map((r) => ({ name: renderText(s.people[r.to]?.name ?? r.to, s, content), text: trustText(trustOf(s, me, r.to)) }));

  const plan = s.supportPlans.find((p) => p.owner === me || (role === 'child' && s.people[me] && p.aspiration && ownsAsp(s, me, p.aspiration)));
  const resources = s.resources
    .filter((r) => s.knowledge.some((k) => k.person === me && k.fact === r.id))
    .map((r) => ({ name: content.resources[r.id]?.name ?? r.id, status: RESOURCE_STATUS_LABEL[r.status] ?? r.status }));
  // 初期から知っている資源（まだ状態記録のないもの）
  for (const k of s.knowledge) {
    if (k.person === me && content.resources[k.fact] && !s.resources.some((r) => r.id === k.fact)) {
      resources.push({ name: content.resources[k.fact]!.name, status: '知っている' });
    }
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
    plan: plan
      ? {
          status: plan.status === 'active' ? '進行中' : '止まっている',
          consent: { granted: '本人の同意あり', refused: '本人は同意していない', not_asked: '同意を確認していない' }[plan.consent],
          steps: plan.steps.map((x) => ({ text: x.text, done: x.done })),
        }
      : null,
    resources,
  };
}

function isAspiration(s: WorldState, fact: string) {
  return s.aspirations.some((a) => a.id === fact);
}
function ownsAsp(s: WorldState, me: string, asp: string) {
  return s.aspirations.some((a) => a.id === asp && a.owner === me);
}
