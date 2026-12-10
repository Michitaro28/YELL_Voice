import type { CompiledContent } from '@/schemas/content';
import { EngineError } from './conditions';
import type { WorldState } from './types';

/** 差し込み語の許可リスト: {ラベル名} / {money} / {hours:人物ID} / {name:人物ID}。HTML は扱わない（React がエスケープする）。 */
export const PLACEHOLDER_RE = /\{([a-z_]+)(?::([a-z0-9_]+))?\}/g;

export function renderText(template: string, s: WorldState, content: CompiledContent): string {
  return template.replace(PLACEHOLDER_RE, (_m, key: string, arg?: string) => {
    if (key === 'money') return (Object.values(s.households)[0]?.money ?? 0).toLocaleString('ja-JP');
    if (key === 'hours' || key === 'name') {
      const p = arg ? s.people[arg] : undefined;
      if (!p) throw new EngineError(`差し込み語 {${key}:${arg}} の人物がいない`);
      return key === 'hours' ? String(p.hours) : p.name;
    }
    const label = content.scenario.labels[key];
    if (!label) throw new EngineError(`未定義の差し込み語 {${key}}`);
    const v = s.people[label.person]?.traits[label.trait];
    return (v !== undefined ? label.map[v] : undefined) ?? label.map['default'] ?? key;
  });
}

/** 内部の整数日を暦（月日）に変換する。年は持たない。 */
export function dayToDate(content: CompiledContent, day: number): string {
  const base = Date.UTC(2025, content.scenario.start_month - 1, content.scenario.start_day);
  const d = new Date(base + day * 86400000);
  return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日`;
}
