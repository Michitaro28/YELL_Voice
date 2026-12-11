/** 場面の絵（表示専用データ）の検証と、絵の演出から他視点の情報が漏れないことの確認。 */
import { describe, expect, it } from 'vitest';
import { compileContent } from '@/content/compile';
import { decisionsVisibleTo, voicesVisibleTo, weatherOf } from '@/visual/Stage';
import { LOOKS } from '@/schemas/content';
import { listWorkIds, loadRawContent } from '../../scripts/load-content';
import { content, run } from './helpers';

describe('場面の絵のデータ', () => {
  it('すべてのイベントに場面（場所・人物）がある', () => {
    for (const ev of Object.values(content.events)) {
      expect(ev.stage, ev.id).toBeDefined();
      for (const p of ev.stage!.cast) expect(content.scenario.people.some((x) => x.id === p)).toBe(true);
    }
  });

  it('場面に未定義の人物を描こうとするとコンパイルで検出する', () => {
    const raw = loadRawContent();
    const root = structuredClone(raw.scenario) as { events: { stage?: { cast: string[] } }[] };
    root.events[0]!.stage!.cast = ['p_nobody'];
    expect(() => compileContent({ ...raw, scenario: root })).toThrow(/p_nobody/);
  });

  it('天気は日付だけで決まる（6月は雨が多く、7月からは晴れ）', () => {
    expect(weatherOf(6, 1)).toBe('rain');
    expect(weatherOf(6, 4)).toBe('clear');
    expect(weatherOf(7, 1)).toBe('clear');
  });

  it('雪の季節の作品では、雨の月の天気が雪になる', () => {
    expect(weatherOf(1, 1, [12, 1, 2], true)).toBe('snow');
    expect(weatherOf(1, 4, [12, 1, 2], true)).toBe('clear');
    expect(weatherOf(4, 1, [12, 1, 2], true)).toBe('clear');
  });

  it('作品ごとに季節の呼び名と見た目があり、夏だけに偏らない', () => {
    for (const id of listWorkIds()) {
      const c = compileContent(loadRawContent(id));
      const w = c.scenario.work;
      expect(w.season, id).not.toBe('');
      expect(LOOKS, id).toContain(w.look);
    }
    const seasons = new Set(listWorkIds().map((id) => compileContent(loadRawContent(id)).scenario.work.season));
    expect(seasons.size).toBeGreaterThanOrEqual(4);
  });
});

describe('声と決定の演出は、その視点で知りえたものだけ', () => {
  it('子どもが養育者に話した声は、支援者の視点には出ない', () => {
    const s = run('child', { decide_to_tell: 'tell_caregiver' });
    const v = s.voiceRecords.find((x) => x.method !== 'none')!;
    expect(v.event).toBe('decide_to_tell');
    const ids = Object.fromEntries(Object.values(s.people).map((p) => [p.role, p.id]));
    expect(voicesVisibleTo(s, ids.child!, v.event!, v.day)).toHaveLength(1);
    expect(voicesVisibleTo(s, ids.caregiver!, v.event!, v.day)).toHaveLength(1);
    expect(voicesVisibleTo(s, ids.supporter!, v.event!, v.day)).toHaveLength(0);
  });

  it('声にしなかった気持ちは、本人にだけ見える', () => {
    const s = run('child', { decide_to_tell: 'stay_silent' });
    const v = s.voiceRecords.find((x) => x.method === 'none')!;
    const ids = Object.fromEntries(Object.values(s.people).map((p) => [p.role, p.id]));
    expect(voicesVisibleTo(s, ids.child!, v.event!, v.day)).toHaveLength(1);
    expect(voicesVisibleTo(s, ids.caregiver!, v.event!, v.day)).toHaveLength(0);
  });

  it('決定は、決めた人と、伝えられた本人にだけ見える', () => {
    const s = run('child', { decide_to_tell: 'tell_caregiver', caregiver_response: 'redirect_study' });
    const d = s.decisions.find((x) => x.outcome === 'rewritten')!;
    const ids = Object.fromEntries(Object.values(s.people).map((p) => [p.role, p.id]));
    expect(decisionsVisibleTo(s, ids.caregiver!, d.event!, d.day)).toHaveLength(1);
    expect(decisionsVisibleTo(s, ids.child!, d.event!, d.day)).toHaveLength(1);
    expect(decisionsVisibleTo(s, ids.supporter!, d.event!, d.day)).toHaveLength(0);
  });
});
