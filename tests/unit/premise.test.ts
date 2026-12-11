/** この夏の前提（選んでいない初期条件）と、選べない出来事の検証。 */
import { describe, expect, it } from 'vitest';
import { compileContent, ContentError } from '@/content/compile';
import { applyEffect } from '@/engine/effects';
import { createGame } from '@/engine/engine';
import { oddsText, premiseFor } from '@/engine/projection';
import type { Role } from '@/schemas/content';
import { loadRawContent } from '../../scripts/load-content';
import { content, findSeed, run } from './helpers';

const ROLES: Role[] = ['child', 'caregiver', 'supporter'];

describe('この夏の前提', () => {
  it('世界生成の結果を記録し、どの生成キーにも値が入る', () => {
    const s = createGame(content, { seed: 'premise-1', role: 'child' });
    for (const g of content.scenario.generation) {
      expect(g.options.map((o) => o.value)).toContain(s.generated[g.key]);
    }
  });

  it('視点ごとに、その人の本文がある前提だけを見せる（他の視点の文は出さない）', () => {
    for (let i = 0; i < 30; i++) {
      for (const role of ROLES) {
        const s = createGame(content, { seed: `p-${i}`, role });
        const items = premiseFor(content, s, role);
        expect(items.length).toBeGreaterThan(0);
        for (const it of items) {
          const def = content.scenario.premise.find((p) => p.id === it.id)!;
          expect(def.text[role], it.id).toBeDefined();
          if (def.when) expect(s.generated[def.when.key]).toBe(def.when.value);
        }
      }
    }
  });

  it('子どもには家計の金額も、養育者の価値観も見せない', () => {
    for (let i = 0; i < 30; i++) {
      const s = createGame(content, { seed: `c-${i}`, role: 'child' });
      const text = premiseFor(content, s, 'child').map((p) => p.text).join('\n');
      expect(text).not.toMatch(/円/);
      expect(text).not.toMatch(/勉強が大事|自分で選ぶことを/);
    }
  });

  it('養育者に見せる金額は、世界生成で決まる家計の値と一致する', () => {
    for (let i = 0; i < 20; i++) {
      const s = createGame(content, { seed: `m-${i}`, role: 'caregiver' });
      const money = premiseFor(content, s, 'caregiver').find((p) => p.icon === 'money')!;
      const opt = content.scenario.generation.find((g) => g.key === 'household_money')!.options.find((o) => o.value === s.generated['household_money'])!;
      expect(money.text).toContain(opt.vars['household.money']!.toLocaleString('ja-JP'));
    }
  });

  it('出やすさは generation の重みから「n回にm回」で示す', () => {
    expect(oddsText(1 / 3)).toBe('3回に1回');
    expect(oddsText(2 / 3)).toBe('3回に2回');
    expect(oddsText(1 / 2)).toBe('2回に1回');
    const s = createGame(content, { seed: 'odds', role: 'caregiver' });
    const shift = premiseFor(content, s, 'caregiver').find((p) => p.icon === 'day' || p.icon === 'night')!;
    expect(shift.odds).toBe(s.generated['caregiver_shift'] === 'day' ? '3回に2回' : '3回に1回');
  });

  it('前提の when が世界生成にない値を指したら、ビルドで止める', () => {
    const raw = loadRawContent();
    const sc = structuredClone(raw.scenario) as { scenario: { premise: { when?: { key: string; value: string } }[] } };
    sc.scenario.premise.find((p) => p.when)!.when = { key: 'household_money', value: 'no_such' };
    expect(() => compileContent({ ...raw, scenario: sc })).toThrow(ContentError);
  });
});

describe('選べない出来事', () => {
  it('forced イベントは選択肢が一つで、条件もコストもない', () => {
    const forced = Object.values(content.events).filter((e) => e.forced);
    expect(forced.length).toBeGreaterThanOrEqual(4);
    for (const e of forced) {
      expect(e.choices, e.id).toHaveLength(1);
      expect(e.choices[0]!.conditions, e.id).toHaveLength(0);
      expect(e.choices[0]!.costs, e.id).toHaveLength(0);
    }
  });

  it('forced イベントに選択肢を二つ書いたら、ビルドで止める', () => {
    const raw = loadRawContent();
    const sc = structuredClone(raw.scenario) as { events: { id: string; choices: { id: string }[] }[] };
    const ev = sc.events.find((e) => e.id === 'heat_alert')!;
    ev.choices.push({ ...ev.choices[0]!, id: 'go_out' });
    expect(() => compileContent({ ...raw, scenario: sc })).toThrow(ContentError);
  });

  it('プレイヤーの番では、選べない出来事として一つだけ出る', () => {
    let s = run('child', {}, { seed: 'forced' });
    expect(s.history.some((h) => h.event === 'heat_alert')).toBe(true);
    s = createGame(content, { seed: 'forced', role: 'child' });
    expect(s.awaiting?.forced).toBe(false);
  });

  it('夜勤の前提があると夜勤が増え、子どもはひとりで夕ごはんを食べる日がある', () => {
    const seed = findSeed((s) => s.generated['caregiver_shift'] === 'night_some');
    const s = run('child', {}, { seed });
    expect(s.flags).toContain('more_night_shift');
    expect(s.flags).toContain('ate_alone');
    expect(s.people['p_caregiver']!.weeklyHours).toBe(1);
    const day = findSeed((x) => x.generated['caregiver_shift'] === 'day');
    expect(run('child', {}, { seed: day }).flags).not.toContain('more_night_shift');
  });

  it('家計が苦しい前提のときだけ、急な出費が起きる（お金は0より下がらない）', () => {
    const tight = findSeed((s) => s.generated['household_money'] === 'tight');
    expect(run('caregiver', {}, { seed: tight }).history.some((h) => h.event === 'sudden_expense')).toBe(true);
    const room = findSeed((s) => s.generated['household_money'] === 'room');
    expect(run('caregiver', {}, { seed: room }).history.some((h) => h.event === 'sudden_expense')).toBe(false);
  });

  it('add_var の min は、その値より下げない（負にして失敗させない）', () => {
    const s = createGame(content, { seed: 'clamp', role: 'child' });
    applyEffect(s, content, { op: 'add_var', var: 'household.money', delta: -999999, min: 0 });
    expect(s.households['h_main']!.money).toBe(0);
    expect(() => applyEffect(s, content, { op: 'add_var', var: 'household.money', delta: -1 })).toThrow();
  });
});
