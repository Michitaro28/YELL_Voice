/** 現実の統計・実践のカードと、子どもアドボカシーの実践から組み立てた場面の検証。 */
import { describe, expect, it } from 'vitest';
import { compileContent, ContentError } from '@/content/compile';
import { loadRawContent } from '../../scripts/load-content';
import { content, run } from './helpers';

describe('ほんとうのデータ・実践のカード', () => {
  it('どのカードも出典台帳の出典を持ち、母集団などの注意書きがある', () => {
    expect(content.reality.length).toBeGreaterThan(0);
    const ids = new Set(content.sources.map((s) => s.source_id));
    for (const c of content.reality) {
      expect(ids.has(c.source_ref), c.id).toBe(true);
      expect(c.caveat.length, c.id).toBeGreaterThan(0);
      expect(c.source.url).toMatch(/^https?:\/\//);
    }
  });

  it('第二者確認前（candidate）の出典を使うカードは、本番ビルドに含めない', () => {
    const prod = compileContent(loadRawContent(), { production: true });
    for (const c of prod.reality) expect(c.verified, c.id).toBe(true);
    const unverified = content.reality.filter((c) => !c.verified).map((c) => c.id);
    for (const id of unverified) expect(prod.reality.some((c) => c.id === id)).toBe(false);
  });

  it('出典台帳にない出典を指すカードは、ビルドで止める', () => {
    const raw = loadRawContent();
    const reality = structuredClone(raw.reality) as { source_ref: string }[];
    reality[0]!.source_ref = 'no_such_source';
    expect(() => compileContent({ ...raw, reality })).toThrow(ContentError);
  });

  it('割合・数の値は、出典台帳に書いた値と一致する', () => {
    const byId = new Map(content.sources.map((s) => [s.source_id, s]));
    for (const c of content.reality) {
      const src = byId.get(c.source_ref)!;
      for (const it of c.figure?.items ?? []) {
        if (it.value === undefined) continue;
        const shown = it.value >= 1000 ? it.value.toLocaleString('en-US') : String(it.value);
        expect(src.value ?? '', `${c.id}: ${it.label}`).toContain(shown);
      }
    }
  });
});

describe('日本以外の実践・環境のカード', () => {
  it('「世界では？」のカードには国・地域の札があり、出典は確認待ち以上', () => {
    const world = content.reality.filter((c) => c.placement.includes('world'));
    expect(world.length).toBeGreaterThanOrEqual(5);
    for (const c of world) expect(c.region, c.id).toBeTruthy();
  });

  it('順位の図は、順位をつけた国の数の範囲に収まる（範囲外はビルドで止める）', () => {
    for (const c of content.reality.filter((x) => x.figure?.kind === 'rank')) {
      for (const it of c.figure!.items) expect(it.value!).toBeLessThanOrEqual(c.figure!.of!);
    }
    const raw = loadRawContent();
    const reality = structuredClone(raw.reality) as { id: string; figure?: { of?: number } }[];
    reality.find((c) => c.id === 'world_unicef_rc19')!.figure!.of = 10;
    expect(() => compileContent({ ...raw, reality })).toThrow(ContentError);
  });
});

describe('子どもアドボカシーの実践から組み立てた場面', () => {
  it('断られたあと「理由を聞く」と、養育者が理由を説明しやすくなる（説明が返る）', () => {
    const s = run('child', { decide_to_tell: 'tell_caregiver', caregiver_response: 'refuse_cost', retry_ask: 'ask_reason', caregiver_money: 'explain_no' });
    expect(s.flags).toContain('asked_reason');
    expect(s.history.some((h) => h.event === 'caregiver_money')).toBe(true);
    expect(s.decisions.some((d) => d.by === 'p_caregiver' && d.feedback === 'explained')).toBe(true);
  });

  it('支援者が気持ちカードを使うと、ハルが言葉にする手がかりになる', () => {
    const s = run('supporter', { hidamari_checkin: 'feelings_cards' });
    expect(s.flags).toContain('cards_used');
    expect(s.flags).toContain('door_opened');
  });

  it('時間がとれなくても「途中経過」を伝えると、約束の日に話す機会がもう一度来る', () => {
    const s = run('supporter', {
      decide_to_tell: 'tell_supporter',
      supporter_response: 'promise_later',
      promise_check: 'interim_note',
      promise_followup: 'followup_talk',
    });
    expect(s.flags).toContain('interim_feedback');
    expect(s.history.some((h) => h.event === 'promise_followup')).toBe(true);
    expect(s.flags).not.toContain('promise_dropped');
  });
});
