/** 多数シードの自動試行: 矛盾・無限ループ・到達不能分岐を検出する（設計書 §20）。 */
import { describe, expect, it } from 'vitest';
import { choose, createGame } from '@/engine/engine';
import { pickThemes } from '@/engine/endings';
import { keyedRandom } from '@/engine/rng';
import { compileContent } from '@/content/compile';
import { listWorkIds, loadRawContent } from '../../scripts/load-content';

describe('多数シードの自動試行', () => {
  it.each(listWorkIds())('%s: 全視点・ランダムな選択で必ず終了し、全テーマ・全イベントに到達できる', (work) => {
    const content = compileContent(loadRawContent(work));
    const themes = new Set<string>();
    const events = new Set<string>();
    for (const role of ['child', 'caregiver', 'supporter'] as const) {
      for (let i = 0; i < 250; i++) {
        const seed = `fuzz-${i}`;
        let s = createGame(content, { seed, role });
        let n = 0;
        while (!s.ended) {
          const av = s.awaiting!.choices.filter((c) => c.available);
          expect(av.length).toBeGreaterThan(0);
          s = choose(content, s, av[Math.floor(keyedRandom(seed, `p${n++}`) * av.length)]!.id);
          expect(n).toBeLessThan(60);
        }
        expect(s.day).toBeLessThanOrEqual(content.scenario.end_day);
        for (const h of s.history) events.add(h.event);
        for (const t of pickThemes(content, s)) themes.add(t.id);
        // 資源は負にならない
        expect(s.households.h_main!.money).toBeGreaterThanOrEqual(0);
        for (const p of Object.values(s.people)) expect(p.hours).toBeGreaterThanOrEqual(0);
        // 終了時には必ずエンディングに到達している
        expect(s.history.at(-1)!.event).toBe('ending');
      }
    }
    expect([...themes].sort()).toEqual(content.endings.map((t) => t.id).sort());
    expect([...events].sort()).toEqual(Object.keys(content.events).sort());
  }, 30_000); // 750回の通しプレイ。出来事が増えると時間がかかるので余裕を持たせる
});
