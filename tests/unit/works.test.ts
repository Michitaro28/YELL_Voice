/** 複数の作品: たねで作品が決まり、作品ごとの決まりごとを守っている（D-026）。 */
import { describe, expect, it } from 'vitest';
import { compileContent } from '@/content/compile';
import { choose, createGame } from '@/engine/engine';
import { exportJson, parseImport, toSaveRecord } from '@/persistence/saves';
import type { CompiledContent } from '@/schemas/content';
import { listWorkIds, loadRawContent } from '../../scripts/load-content';

const ALL: Record<string, CompiledContent> = Object.fromEntries(listWorkIds().map((id) => [id, compileContent(loadRawContent(id))]));
const lookup = (id: string) => ALL[id];

describe('作品の抽選', () => {
  it('同じたねなら同じ作品、多くのたねで全作品が出る', async () => {
    const { pickWork } = await import('@/content');
    expect(pickWork('same-seed')).toBe(pickWork('same-seed'));
    const seen = new Set<string>();
    for (let i = 0; i < 300; i++) seen.add(pickWork(`w-${i}`));
    expect([...seen].sort()).toEqual(listWorkIds());
  });
});

describe.each(listWorkIds())('作品 %s', (id) => {
  const c = ALL[id]!;
  it('ファイル名と scenario.id が一致し、国コードと国名がある', () => {
    expect(c.scenario.id).toBe(id);
    expect(c.scenario.country).toMatch(/^[A-Z]{2}$/);
    expect(c.scenario.work.country_name.length).toBeGreaterThan(0);
  });
  it('架空の資源は名称に（架空）を含む', () => {
    for (const r of Object.values(c.resources)) if (r.fictional) expect(r.name).toContain('（架空）');
  });
  it('「今月」を使わない', () => {
    expect(JSON.stringify(c)).not.toContain('今月');
  });
  it('セーブは作品IDつきで保存され、別の作品の読み込み時にも元の作品で再生される', () => {
    let s = createGame(c, { seed: 'save-work', role: 'child' });
    for (let n = 0; n < 3 && !s.ended; n++) s = choose(c, s, s.awaiting!.choices.find((x) => x.available)!.id);
    const rec = toSaveRecord(s, 'abc', 'x');
    expect(rec.scenarioId).toBe(id);
    const r = parseImport(lookup, exportJson(rec));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.state.scenarioId).toBe(id);
  });
});

describe('知らない作品のセーブ', () => {
  it('この版にない作品のセーブは、わかる言葉で断る', () => {
    const c = ALL.jp_summer_art!;
    const s = createGame(c, { seed: 'x', role: 'child' });
    const rec = { ...toSaveRecord(s, 'abc', 'x'), scenarioId: 'zz_unknown' };
    const r = parseImport(lookup, exportJson(rec));
    expect(r.ok).toBe(false);
  });
});
