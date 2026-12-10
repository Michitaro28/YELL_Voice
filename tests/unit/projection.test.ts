/** 設計書 §6, §20: 子どもの内面が他視点の UI に漏れない。隠しパラメータを出さない。 */
import { describe, expect, it } from 'vitest';
import { projectFor } from '@/engine/projection';
import { content, run } from './helpers';

const HIDDEN_TRAIT_VALUES = ['education_first', 'child_choice', 'night_some', 'reserved', 'heavy'];

describe('視点別 projection', () => {
  it('子どもが黙っている間、親・支援者は希望の中身を知らない', () => {
    const s = run('caregiver', {
      decide_to_tell: 'stay_silent',
      caregiver_notice: 'let_it_be',
      supporter_notice: 'leave_alone',
      second_chance: 'keep_silent',
    });
    for (const role of ['caregiver', 'supporter'] as const) {
      const v = projectFor(content, s, role);
      expect(v.aspirations).toEqual([]);
      const all = v.log.map((e) => e.text).join('\n');
      expect(all).not.toContain('だめ」と言われる気がした'); // 子どもの内面の文
      expect(all).not.toContain('参加費12,000円'); // 子どもだけが見たポスター
    }
    expect(projectFor(content, s, 'child').aspirations[0]!.text).toBe('夏の美術講座に参加したい');
  });

  it('他者には「受け取った内容・解釈」を見せ、本人の内面の文を見せない', () => {
    const s = run('caregiver', { decide_to_tell: 'tell_caregiver', caregiver_response: 'redirect_study', retry_ask: 'give_up' });
    const cg = projectFor(content, s, 'caregiver');
    expect(cg.aspirations[0]!.text).toContain('勉強');
    expect(cg.aspirations[0]!.status).toBeUndefined();
  });

  it('行動主体の結果文は、ほかの視点には出ない（観察できることだけ）', () => {
    for (const seed of ['p1', 'p2', 'p3', 'p4', 'p5']) {
      const s = run('child', {}, { seed });
      for (const h of s.history) {
        if (h.actor === 'system' || !h.choice) continue;
        const choice = content.events[h.event]!.choices.find((c) => c.id === h.choice)!;
        if (!choice.result) continue;
        for (const r of ['child', 'caregiver', 'supporter'] as const) {
          if (r === h.actor) continue;
          expect(h.texts[r] ?? '').not.toContain(choice.result.replace(/\{[^}]+\}/g, '').slice(0, 12));
        }
      }
    }
  });

  it('隠しパラメータ（価値観・勤務・気質・業務量）を projection に出さない', () => {
    for (const seed of ['h1', 'h2', 'h3']) {
      const s = run('supporter', {}, { seed });
      for (const role of ['child', 'caregiver', 'supporter'] as const) {
        const json = JSON.stringify(projectFor(content, s, role));
        for (const v of HIDDEN_TRAIT_VALUES) expect(json).not.toContain(v);
      }
    }
  });

  it('子どもには家計の数値を見せない', () => {
    const s = run('child', {});
    expect(projectFor(content, s, 'child').money).toBeNull();
    expect(projectFor(content, s, 'caregiver').money).not.toBeNull();
    expect(projectFor(content, s, 'supporter').money).toBeNull();
  });
});
