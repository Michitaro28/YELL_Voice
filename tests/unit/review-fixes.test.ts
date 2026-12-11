/** コードレビュー（2026-12-11）で見つかった不具合の回帰テスト。 */
import { describe, expect, it } from 'vitest';
import { compileContent, ContentError } from '@/content/compile';
import { ChoiceUnavailableError, choose, createGame, EngineError } from '@/engine/engine';
import { projectFor } from '@/engine/projection';
import { importAsNew, listSaves, putSave, deleteSave, deleteAllSaves, toSaveRecord } from '@/persistence/saves';
import { useGame } from '@/stores/game';
import { loadRawContent } from '../../scripts/load-content';
import { content } from './helpers';

type Root = { scenario: Record<string, unknown>; events: unknown[] };

/** 本番シナリオを土台に、イベントと（必要なら）シナリオ設定を差し替える。 */
function mini(events: object[], initial: { event: string; day: number }[], patch: (sc: Record<string, unknown>) => void = () => {}) {
  const raw = loadRawContent();
  const root = structuredClone(raw.scenario) as Root;
  root.scenario.initial_events = initial;
  patch(root.scenario);
  root.events = events;
  return compileContent({ ...raw, scenario: root });
}
const ok = (effects: object[] = [], extra: object = {}) => [{ id: 'ok', label: 'ok', effects, npc: { weight: 1, reason: 'r' }, ...extra }];
const E = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  version: 1,
  fictional: true,
  country: 'JP',
  title: id,
  actor: 'system',
  narrative: { child: id, supporter: id },
  choices: ok(),
  review_status: 'draft',
  ...extra,
});

describe('スキップに罰を付けない', () => {
  it('条件やコストのある skip_choice はコンパイルで拒否される', () => {
    const skip = { id: 'skip', label: 'とばす', costs: [{ var: 'person.p_child.hours', amount: 1 }], npc: { weight: 1, reason: 'r' } };
    expect(() =>
      mini([E('hard', { actor: 'child', sensitivity: 'moderate', skip_choice: 'skip', choices: [...ok(), skip] })], [{ event: 'hard', day: 0 }]),
    ).toThrow(/skip_choice skip には条件やコストを付けない/);
    const free = { ...skip, costs: [] };
    expect(() =>
      mini([E('hard', { actor: 'child', sensitivity: 'moderate', skip_choice: 'skip', choices: [...ok(), free] })], [{ event: 'hard', day: 0 }]),
    ).not.toThrow();
  });
});

describe('お金の表示', () => {
  it('月ごとに戻らないお金を「今月」と呼ばない', () => {
    expect(JSON.stringify(content)).not.toContain('今月');
  });
});

describe('資源の状態は、見聞きした人にだけわかる', () => {
  it('支援者が知った「枠が埋まっていた」は、存在だけ知る親には見えない。話を聞いたら見える', () => {
    const know = (person: string) => ({ op: 'know', person, fact: 'res_culture_grant', source: 'hearsay' });
    const c = mini(
      [
        E('learn', { choices: ok([know('p_caregiver'), know('p_supporter'), { op: 'schedule', event: 'check', delay_days: 1 }]) }),
        E('check', {
          choices: ok([{ op: 'resource', resource: 'res_culture_grant', status: 'full', inform: ['p_supporter'] }, { op: 'schedule', event: 'tell', delay_days: 1 }]),
        }),
        E('tell', { choices: ok([{ op: 'set_flag', key: 'told' }]) }),
      ],
      [{ event: 'learn', day: 0 }],
    );
    const s = createGame(c, { seed: 's', role: 'child' });
    const statusOf = (role: 'caregiver' | 'supporter') => projectFor(c, s, role).resources.find((r) => r.name.includes('応援金'))?.status;
    expect(statusOf('supporter')).toBe('枠が埋まっていた');
    expect(statusOf('caregiver')).toBe('知っている');

    const c2 = mini(
      [
        E('learn', { choices: ok([know('p_caregiver'), { op: 'schedule', event: 'check', delay_days: 1 }]) }),
        E('check', { choices: ok([{ op: 'resource', resource: 'res_culture_grant', status: 'full', inform: ['p_supporter'] }, { op: 'schedule', event: 'tell', delay_days: 1 }]) }),
        E('tell', { choices: ok([{ op: 'know', person: 'p_caregiver', fact: 'res_culture_grant', source: 'statement', from: 'p_supporter' }]) }),
      ],
      [{ event: 'learn', day: 0 }],
    );
    const s2 = createGame(c2, { seed: 's', role: 'child' });
    expect(projectFor(c2, s2, 'caregiver').resources.find((r) => r.name.includes('応援金'))?.status).toBe('枠が埋まっていた');
  });

  it('行動した本人は、自分が変えた資源の状態を知る', () => {
    const c = mini(
      [
        E('act', {
          actor: 'child',
          choices: ok([
            { op: 'know', person: 'p_child', fact: 'res_library_sketch', source: 'statement' },
            { op: 'resource', resource: 'res_library_sketch', status: 'used' },
          ]),
        }),
      ],
      [{ event: 'act', day: 0 }],
    );
    const s = choose(c, createGame(c, { seed: 's', role: 'child' }), 'ok');
    expect(projectFor(c, s, 'child').resources.find((r) => r.name.includes('スケッチ'))?.status).toBe('利用した');
  });
});

describe('支援計画は、知らされた範囲だけ見える', () => {
  it('子どもは、知らされていない計画も、知らされた後の変更も見えない', () => {
    const asp = { op: 'aspiration', id: 'asp_workshop', owner: 'p_child', text: '講座に行きたい', status: 'formed' };
    const plan = (action: string, extra: object = {}) => ({ op: 'plan', aspiration: 'asp_workshop', action, ...extra });
    const step = (n: number, next: string | null, effects: object[]) =>
      E(`s${n}`, { actor: 'supporter', choices: ok([...effects, ...(next ? [{ op: 'schedule', event: next, delay_days: 1 }] : [])]) });
    const c0 = mini([step(1, null, [asp, plan('create', { owner: 'p_supporter', step: '内部メモ' })])], [{ event: 's1', day: 0 }]);
    expect(projectFor(c0, createGame(c0, { seed: 's', role: 'child' }), 'child').plan).toBeNull();

    const cAll = mini(
      [
        step(1, 's2', [asp, plan('create', { owner: 'p_supporter', step: '内部メモ' })]),
        step(2, 's3', [plan('add_step', { step: 'こども向けの手順', inform: ['p_child'] })]),
        step(3, 's4', [plan('suspend')]),
        step(4, null, [plan('add_step', { step: '後から足した手順' })]),
      ],
      [{ event: 's1', day: 0 }],
    );
    const s = createGame(cAll, { seed: 's', role: 'child' });
    const child = projectFor(cAll, s, 'child').plan!;
    expect(child.status).toBe('進行中');
    expect(child.steps.map((x) => x.text)).toEqual(['内部メモ', 'こども向けの手順']);
    const sup = projectFor(cAll, s, 'supporter').plan!;
    expect(sup.status).toBe('止まっている');
    expect(sup.steps).toHaveLength(3);
    expect(projectFor(cAll, s, 'caregiver').plan).toBeNull();
  });

  it('同意を確認された本人には、その時点の計画が知らされる', () => {
    const c = mini(
      [
        E('a', {
          actor: 'supporter',
          choices: ok([
            { op: 'aspiration', id: 'asp_workshop', owner: 'p_child', text: 'x', status: 'formed' },
            { op: 'plan', aspiration: 'asp_workshop', action: 'create', owner: 'p_supporter', step: '話を聞く' },
            { op: 'plan', aspiration: 'asp_workshop', action: 'consent', consent: 'granted' },
          ]),
        }),
      ],
      [{ event: 'a', day: 0 }],
    );
    const s = createGame(c, { seed: 's', role: 'child' });
    expect(projectFor(c, s, 'child').plan?.consent).toBe('本人の同意あり');
  });
});

describe('予約の前倒し', () => {
  it('予約済みのイベントに、より早い予約が来たら早いほうで起きる（一度だけ）', () => {
    const c = mini(
      [
        E('far', { choices: ok([{ op: 'schedule', event: 'x', delay_days: 30 }, { op: 'schedule', event: 'near', delay_days: 5 }]) }),
        E('near', { choices: ok([{ op: 'schedule', event: 'x', delay_days: 0 }]) }),
        E('x'),
      ],
      [{ event: 'far', day: 0 }],
    );
    const s = createGame(c, { seed: 's', role: 'child' });
    expect(s.history.filter((h) => h.event === 'x').map((h) => h.day)).toEqual([5]);
  });

  it('遅い予約は、既存の早い予約を遅らせない', () => {
    const c = mini(
      [E('a', { choices: ok([{ op: 'schedule', event: 'x', delay_days: 3 }, { op: 'schedule', event: 'x', delay_days: 20 }]) }), E('x')],
      [{ event: 'a', day: 0 }],
    );
    const s = createGame(c, { seed: 's', role: 'child' });
    expect(s.history.filter((h) => h.event === 'x').map((h) => h.day)).toEqual([3]);
  });
});

describe('エラーの区別', () => {
  it('選べない選択肢と、その後の内容の不具合を区別する', () => {
    const c = mini(
      [
        E('pick', { actor: 'child', choices: [...ok([{ op: 'schedule', event: 'broken', delay_days: 0 }]), { id: 'locked', label: 'x', conditions: [{ op: 'flag', key: 'no' }], unavailable_text: 'だめ' }] }),
        E('broken', { choices: ok([{ op: 'add_var', var: 'household.money', delta: -99999999 }]) }),
      ],
      [{ event: 'pick', day: 0 }],
    );
    const s = createGame(c, { seed: 's', role: 'child' });
    expect(() => choose(c, s, 'locked')).toThrow(ChoiceUnavailableError);
    let err: unknown;
    try {
      choose(c, s, 'ok');
    } catch (e) {
      err = e;
    }
    expect(err).toBeInstanceOf(EngineError);
    expect(err).not.toBeInstanceOf(ChoiceUnavailableError);
  });

  it('ストア: 選べない選択肢だけを「選べません」と伝える', () => {
    const g = useGame.getState();
    g.start('store-test', 'child', 'none');
    useGame.getState().pick('no_such_choice');
    expect(useGame.getState().notice).toBe('その選択肢は、いまは選べません。');
    useGame.getState().quit();
  });
});

describe('世界生成の変数', () => {
  it('hours は今週分だけ、weekly_hours は毎週の基準も変える', () => {
    const gen = (vars: Record<string, number>) => (sc: Record<string, unknown>) => {
      (sc.generation as unknown[]).push({ key: 'g', evidence_kind: 'game_assumption', note: 'n', options: [{ value: 'v', weight: 1, vars }] });
    };
    const events = [E('a', { narrative: { child: 'a' } })];
    const c1 = mini(events, [{ event: 'a', day: 0 }], gen({ 'person.p_child.hours': 3 }));
    const p1 = createGame(c1, { seed: 's', role: 'child' }).people.p_child!;
    expect([p1.hours, p1.weeklyHours]).toEqual([3, 10]);
    const c2 = mini(events, [{ event: 'a', day: 0 }], gen({ 'person.p_child.weekly_hours': 4 }));
    const p2 = createGame(c2, { seed: 's', role: 'child' }).people.p_child!;
    expect([p2.hours, p2.weeklyHours]).toEqual([4, 4]);
  });

  it('生成の人物 ID の打ち間違いをコンパイルで検出する', () => {
    const raw = loadRawContent();
    const root = structuredClone(raw.scenario) as { scenario: { generation: { person?: string; options: { vars: Record<string, number> }[] }[] } };
    root.scenario.generation[0]!.person = 'p_caregivr';
    expect(() => compileContent({ ...raw, scenario: root })).toThrow(/p_caregivr/);
    const root2 = structuredClone(raw.scenario) as typeof root;
    root2.scenario.generation[0]!.options[0]!.vars = { 'person.p_suporter.weekly_hours': 5 };
    expect(() => compileContent({ ...raw, scenario: root2 })).toThrow(ContentError);
  });
});

describe('保存の失敗と読み込みの上書き', () => {
  class MemStorage {
    m = new Map<string, string>();
    full = false;
    getItem(k: string) {
      return this.m.get(k) ?? null;
    }
    setItem(k: string, v: string) {
      if (this.full) throw new DOMException('quota', 'QuotaExceededError');
      this.m.set(k, v);
    }
    removeItem(k: string) {
      if (this.full) throw new DOMException('denied', 'SecurityError');
      this.m.delete(k);
    }
  }
  const record = () => toSaveRecord(createGame(content, { seed: 'imp', role: 'child' }), 'export', 'x');

  it('保存できない端末では例外を出さず false を返す', () => {
    const st = new MemStorage();
    st.full = true;
    expect(putSave(record(), st)).toBe(false);
    expect(deleteSave('export', st)).toBe(false);
    expect(deleteAllSaves(st)).toBe(false);
    expect(deleteAllSaves(null)).toBe(false);
  });

  it('同じ ID のファイルを2回読み込んでも、先に読み込んだものが消えない', () => {
    const st = new MemStorage();
    const a = importAsNew(record(), st, 'save-a');
    const b = importAsNew(record(), st, 'save-b');
    expect(a?.id).toBe('save-a');
    expect(b?.id).toBe('save-b');
    expect(listSaves(st).map((r) => r.id).sort()).toEqual(['save-a', 'save-b']);
  });
});
