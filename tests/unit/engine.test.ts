import { describe, expect, it } from 'vitest';
import { compileContent, ContentError } from '@/content/compile';
import { choose, createGame, EngineError, replay } from '@/engine/engine';
import { evalCondition } from '@/engine/conditions';
import { keyedRandom } from '@/engine/rng';
import { loadRawContent } from '../../scripts/load-content';
import { content } from './helpers';

/** エンジン境界テスト用の最小コンテンツ（本番シナリオを土台に、イベントだけ差し替える）。 */
function mini(events: object[], initial: { event: string; day: number; priority?: number }[]) {
  const raw = loadRawContent();
  const root = structuredClone(raw.scenario) as { scenario: Record<string, unknown>; events: unknown[] };
  root.scenario.initial_events = initial;
  root.events = events;
  return compileContent({ ...raw, scenario: root });
}
const E = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  version: 1,
  fictional: true,
  country: 'JP',
  title: id,
  actor: 'child',
  narrative: { child: id },
  choices: [{ id: 'ok', label: 'ok', npc: { weight: 1, reason: 'r' } }],
  review_status: 'draft',
  ...extra,
});

describe('再現性', () => {
  it('同一 seed・版・選択列で結果が一致する', () => {
    for (const seed of ['a', 'b', 'c', 'xyz123']) {
      let s = createGame(content, { seed, role: 'child' });
      while (!s.ended) s = choose(content, s, s.awaiting!.choices.filter((c) => c.available).at(-1)!.id);
      const again = replay(content, { seed, role: 'child', choices: s.choiceLog });
      expect(JSON.stringify(again)).toBe(JSON.stringify(s));
    }
  });

  it('キー付き乱数: 確率判定は選択の違いに影響されない（もしも比較の安定性）', () => {
    const a = createGame(content, { seed: 'same', role: 'child' });
    const b = createGame(content, { seed: 'same', role: 'supporter' });
    const cond = { op: 'chance', key: 'grant_slots', p: 0.65, evidence_kind: 'game_assumption', note: 'x' } as const;
    expect(evalCondition(cond, a, content)).toBe(evalCondition(cond, b, content));
    expect(keyedRandom('s', 'k')).toBe(keyedRandom('s', 'k'));
    expect(keyedRandom('s', 'k')).not.toBe(keyedRandom('s', 'k2'));
  });

  it('世界生成は seed で決まり、視点に依存しない', () => {
    const a = createGame(content, { seed: 'gen', role: 'child' });
    const b = createGame(content, { seed: 'gen', role: 'caregiver' });
    expect(a.people).toEqual(b.people);
    expect(a.households).toEqual(b.households);
  });
});

describe('時間・イベントの境界', () => {
  it('同日イベントは優先度→IDの安定した順で処理される', () => {
    const c = mini(
      [E('zz_low', { actor: 'system' }), E('aa_high', { actor: 'system', priority: 5 }), E('mm_mid', { actor: 'system' }), E('end', { actor: 'system', priority: -1, choices: [{ id: 'ok', label: 'ok', effects: [{ op: 'end' }], npc: { weight: 1, reason: 'r' } }] })],
      [{ event: 'zz_low', day: 3 }, { event: 'mm_mid', day: 3 }, { event: 'aa_high', day: 3 }, { event: 'end', day: 3 }],
    );
    const s = createGame(c, { seed: 's', role: 'child' });
    expect(s.history.map((h) => h.event)).toEqual(['aa_high', 'mm_mid', 'zz_low', 'end']);
  });

  it('時間スキップで遅延イベント・期限を落とさず、週が替わると時間が戻る', () => {
    const c = mini(
      [
        E('spend', { choices: [{ id: 'ok', label: 'ok', costs: [{ var: 'person.p_child.hours', amount: 10 }], effects: [{ op: 'schedule', event: 'later', delay_days: 30 }] }] }),
        E('later', { actor: 'system' }),
      ],
      [{ event: 'spend', day: 0 }],
    );
    let s = createGame(c, { seed: 's', role: 'child' });
    s = choose(c, s, 'ok');
    expect(s.history.map((h) => [h.event, h.day])).toEqual([
      ['spend', 0],
      ['later', 30],
    ]);
    expect(s.people.p_child!.hours).toBe(10);
  });

  it('同じイベントは重複予約されず、once は一度だけ', () => {
    const c = mini(
      [
        E('dup', { actor: 'system', choices: [{ id: 'ok', label: 'ok', effects: [{ op: 'schedule', event: 'target', delay_days: 1 }, { op: 'schedule', event: 'target', delay_days: 2 }], npc: { weight: 1, reason: 'r' } }] }),
        E('target', { actor: 'system' }),
      ],
      [{ event: 'dup', day: 0 }, { event: 'target', day: 5 }],
    );
    const s = createGame(c, { seed: 's', role: 'child' });
    expect(s.history.filter((h) => h.event === 'target')).toHaveLength(1);
  });

  it('無限連鎖はエラーとして検出される', () => {
    const c = mini(
      [E('loop', { actor: 'system', once: false, choices: [{ id: 'ok', label: 'ok', effects: [{ op: 'schedule', event: 'loop', delay_days: 0 }], npc: { weight: 1, reason: 'r' } }] })],
      [{ event: 'loop', day: 0 }],
    );
    expect(() => createGame(c, { seed: 's', role: 'child' })).toThrow(EngineError);
  });

  it('資源不足の選択肢は理由つきで選べず、選んでもエラーで状態は変わらない', () => {
    const c = mini(
      [E('buy', { choices: [{ id: 'expensive', label: 'x', costs: [{ var: 'household.money', amount: 99999999 }] }, { id: 'free', label: 'y' }] })],
      [{ event: 'buy', day: 0 }],
    );
    const s = createGame(c, { seed: 's', role: 'child' });
    const exp = s.awaiting!.choices.find((x) => x.id === 'expensive')!;
    expect(exp.available).toBe(false);
    expect(exp.reason).toContain('お金が足りない');
    const before = JSON.stringify(s);
    expect(() => choose(c, s, 'expensive')).toThrow(EngineError);
    expect(JSON.stringify(s)).toBe(before);
  });

  it('効果の途中で失敗したら原子的に巻き戻る（負の資源を作らない）', () => {
    const c = mini(
      [E('bad', { choices: [{ id: 'ok', label: 'ok', effects: [{ op: 'set_flag', key: 'half' }, { op: 'add_var', var: 'household.money', delta: -99999999 }] }] })],
      [{ event: 'bad', day: 0 }],
    );
    const s = createGame(c, { seed: 's', role: 'child' });
    expect(() => choose(c, s, 'ok')).toThrow(EngineError);
    expect(s.flags).not.toContain('half');
  });

  it('選べる選択肢がないときは安全な代替で進む', () => {
    const c = mini(
      [E('none', { choices: [{ id: 'never', label: 'x', conditions: [{ op: 'flag', key: 'nope' }] }], fallback: { text: { child: '何もできなかった' } } })],
      [{ event: 'none', day: 0 }],
    );
    const s = createGame(c, { seed: 's', role: 'child' });
    expect(s.ended).toBe(true);
    expect(s.history[0]!.texts.child).toBe('何もできなかった');
  });

  it('NPC も時間（資源）の制約に従う', () => {
    // 話す時間が 0 の養育者 NPC は「手を止めて聞く」(1時間) を選べない。強制しようとしてもエンジンが拒否する。
    const c = mini(
      [
        E('drain', { actor: 'caregiver', narrative: { caregiver: 'x' }, choices: [{ id: 'ok', label: 'ok', costs: [{ var: 'person.p_caregiver.hours', amount: 2 }], npc: { weight: 1, reason: 'r' } }] }),
        E('talk', {
          actor: 'caregiver',
          narrative: { caregiver: 'x' },
          choices: [
            { id: 'listen', label: 'l', costs: [{ var: 'person.p_caregiver.hours', amount: 1 }], npc: { weight: 1000, reason: 'r' } },
            { id: 'later', label: 'w', npc: { weight: 0.001, reason: 'r' } },
          ],
        }),
      ],
      [{ event: 'drain', day: 1 }, { event: 'talk', day: 2 }],
    );
    // 夜勤ありの世界（週2時間）を探す
    let seed = '';
    for (let i = 0; i < 100 && !seed; i++) {
      const g = createGame(c, { seed: `n${i}`, role: 'child' });
      if (g.people.p_caregiver!.weeklyHours === 2) seed = `n${i}`;
    }
    const s = createGame(c, { seed, role: 'child' });
    expect(s.history.find((h) => h.event === 'talk')!.choice).toBe('later');
    expect(() => createGame(c, { seed, role: 'child' }, { npc: (e) => (e === 'talk' ? 'listen' : undefined) })).toThrow(EngineError);
  });
});

describe('コンテンツ検証', () => {
  it('本番コンテンツは検証を通る', () => {
    expect(() => compileContent(loadRawContent())).not.toThrow();
  });

  it('存在しないイベントへの予約を検出する', () => {
    const raw = loadRawContent();
    const root = structuredClone(raw.scenario) as { events: { id: string; choices: { effects: unknown[] }[] }[] };
    root.events[0]!.choices[0]!.effects = [{ op: 'schedule', event: 'nope', delay_days: 1 }];
    expect(() => compileContent({ ...raw, scenario: root })).toThrow(ContentError);
  });

  it('統計由来の確率には出典が必須', () => {
    const raw = loadRawContent();
    const root = structuredClone(raw.scenario) as { events: { id: string; choices: { conditions?: unknown[] }[] }[] };
    root.events[0]!.choices[0]!.conditions = [{ op: 'chance', key: 'k', p: 0.3, evidence_kind: 'observed' }];
    expect(() => compileContent({ ...raw, scenario: root })).toThrow(/source_ref/);
  });

  it('確率は 0〜1 の範囲', () => {
    const raw = loadRawContent();
    const root = structuredClone(raw.scenario) as { events: { id: string; choices: { conditions?: unknown[] }[] }[] };
    root.events[0]!.choices[0]!.conditions = [{ op: 'chance', key: 'k', p: 1.5, evidence_kind: 'game_assumption', note: 'n' }];
    expect(() => compileContent({ ...raw, scenario: root })).toThrow(ContentError);
  });

  it('未検証の出典は本番ビルドで拒否される', () => {
    const raw = loadRawContent();
    const src = {
      source_id: 'src_x', title: 't', publisher: 'p', url: 'https://example.org/', survey_year: null, published: null, retrieved: null,
      population: null, region: null, denominator: null, unit: null, definition: null, value: null, missing: null, license: null,
      application: null, evidence_kind: 'observed', review_status: 'candidate',
    };
    const root = structuredClone(raw.scenario) as { scenario: { source_refs: string[] } };
    root.scenario.source_refs = ['src_x'];
    const sources = [...(raw.sources as unknown[]), src];
    expect(() => compileContent({ ...raw, scenario: root, sources })).not.toThrow();
    expect(() => compileContent({ ...raw, scenario: root, sources }, { production: true })).toThrow(/未検証/);
  });

  it('未確認の相談先は公開コンテンツに含まれず、確認済みには確認日が必須', () => {
    expect(content.contacts.every((c) => c.review_status === 'verified')).toBe(true);
    const raw = loadRawContent();
    const contacts = structuredClone(raw.contacts) as Record<string, unknown>[];
    contacts[0]!.review_status = 'verified';
    expect(() => compileContent({ ...raw, contacts })).toThrow(/確認日/);
  });

  it('相談先 URL にクエリ（識別子）を付けられない', () => {
    const raw = loadRawContent();
    const contacts = structuredClone(raw.contacts) as Record<string, unknown>[];
    Object.assign(contacts[0]!, { url: 'https://example.org/?ref=game', review_status: 'verified', checked_at: '2026-12-11', checked_by: 'x' });
    expect(() => compileContent({ ...raw, contacts })).toThrow(/クエリ/);
  });
});
