import type { CompiledContent, Condition, VarPath } from '@/schemas/content';
import { keyedRandom } from './rng';
import { computeSummary } from './summary';
import type { WorldState } from './types';

export type EngineOptions = {
  /** テスト・「もしも」用: 確率判定を上書きする（キー → 結果）。 */
  chance?: (key: string, p: number) => boolean | undefined;
  /** テスト用: NPC・システムの選択を上書きする。undefined なら通常の重み付き抽選。 */
  npc?: (eventId: string, actor: string, availableChoiceIds: string[]) => string | undefined;
};

export class EngineError extends Error {}

export function readVar(s: WorldState, path: VarPath): number {
  if (path === 'household.money') return firstHousehold(s).money;
  const m = /^person\.([a-z0-9_]+)\.(hours|weekly_hours)$/.exec(path);
  if (!m) throw new EngineError(`unknown var ${path}`);
  const p = s.people[m[1]!];
  if (!p) throw new EngineError(`unknown person in ${path}`);
  return m[2] === 'hours' ? p.hours : p.weeklyHours;
}

export function writeVar(s: WorldState, path: VarPath, value: number): void {
  if (value < 0) throw new EngineError(`資源が負になります: ${path} = ${value}`);
  if (path === 'household.money') {
    firstHousehold(s).money = value;
    return;
  }
  const m = /^person\.([a-z0-9_]+)\.(hours|weekly_hours)$/.exec(path);
  const p = m ? s.people[m[1]!] : undefined;
  if (!m || !p) throw new EngineError(`unknown var ${path}`);
  if (m[2] === 'hours') p.hours = value;
  else p.weeklyHours = value;
}

export function firstHousehold(s: WorldState) {
  const h = Object.values(s.households)[0];
  if (!h) throw new EngineError('household missing');
  return h;
}

export function trustOf(s: WorldState, from: string, to: string): number {
  return s.relationships.find((r) => r.from === from && r.to === to)?.trust ?? 0;
}

export function evalCondition(c: Condition, s: WorldState, content: CompiledContent, opts: EngineOptions = {}): boolean {
  switch (c.op) {
    case 'flag':
      return s.flags.includes(c.key);
    case 'not_flag':
      return !s.flags.includes(c.key);
    case 'var_gte':
      return readVar(s, c.var) >= c.value;
    case 'var_lt':
      return readVar(s, c.var) < c.value;
    case 'trust_gte':
      return trustOf(s, c.from, c.to) >= c.value;
    case 'trust_lt':
      return trustOf(s, c.from, c.to) < c.value;
    case 'trait_is':
      return s.people[c.person]?.traits[c.key] === c.value;
    case 'generated_is':
      return s.generated[c.key] === c.value;
    case 'knows':
      return s.knowledge.some((k) => k.person === c.person && k.fact === c.fact);
    case 'knows_via':
      return s.knowledge.some((k) => k.person === c.person && k.fact === c.fact && k.source === c.source);
    case 'aspiration_status': {
      const a = s.aspirations.find((x) => x.id === c.id);
      return a !== undefined && c.in.includes(a.status);
    }
    case 'chance': {
      // キーのみで決まる（時刻に依存しない）ので、同じ世界では同じ結果になる。
      const forced = opts.chance?.(c.key, c.p);
      if (forced !== undefined) return forced;
      return keyedRandom(s.seed, `chance:${c.key}`) < c.p;
    }
    case 'summary': {
      const decider = deciderOf(content);
      return computeSummary(s, content.scenario.focus_aspiration, decider)[c.key] === c.value;
    }
    case 'all':
      return c.of.every((x) => evalCondition(x, s, content, opts));
    case 'any':
      return c.of.some((x) => evalCondition(x, s, content, opts));
    case 'not':
      return !evalCondition(c.cond, s, content, opts);
  }
}

export function evalAll(cs: readonly Condition[], s: WorldState, content: CompiledContent, opts?: EngineOptions) {
  return cs.every((c) => evalCondition(c, s, content, opts));
}

/** 参加を決める意思決定者（この垂直スライスでは養育者）。 */
export function deciderOf(content: CompiledContent): string {
  const p = content.scenario.people.find((x) => x.role === 'caregiver');
  if (!p) throw new EngineError('caregiver missing');
  return p.id;
}
