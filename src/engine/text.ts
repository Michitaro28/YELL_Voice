import type { CompiledContent } from '@/schemas/content';
import { EngineError } from './conditions';
import type { WorldState } from './types';

/** 差し込み語の許可リスト: {ラベル名} / {money} / {hours:人物ID} / {name:人物ID}。HTML は扱わない（React がエスケープする）。 */
export const PLACEHOLDER_RE = /\{([a-z_]+)(?::([a-z0-9_]+))?\}/g;

export function renderText(template: string, s: WorldState, content: CompiledContent): string {
  return template.replace(PLACEHOLDER_RE, (_m, key: string, arg?: string) => {
    if (key === 'money') return formatMoney(content, Object.values(s.households)[0]?.money ?? 0);
    if (key === 'child') return childName(content, s);
    if (key === 'word') {
      const w = arg ? content.scenario.work.words[arg] : undefined;
      if (w === undefined) throw new EngineError(`差し込み語 {word:${arg}} が未定義`);
      return renderText(w, s, content);
    }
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

/** 作品の通貨で金額を書く（例: 13,200円、€650）。 */
export function formatMoney(content: CompiledContent, n: number): string {
  const c = content.scenario.work.currency;
  const v = n.toLocaleString('ja-JP');
  return c.prefix ? `${c.unit}${v}` : `${v}${c.unit}`;
}

/** 子ども（主人公）の名前。 */
export function childName(content: CompiledContent, s?: WorldState): string {
  const p = content.scenario.people.find((x) => x.role === 'child');
  if (!p) return '子ども';
  return s ? renderText(p.name, s, content) : p.name;
}

/** 「この夏」など、作品の期間の呼び名。 */
export function seasonOf(content: CompiledContent): string {
  return content.scenario.work.season;
}
