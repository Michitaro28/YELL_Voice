/** 設計書 §19 段階1・§20: 声が届かない／届いても実現しない／考慮され実現する 等の分岐を個別に再現する。 */
import { describe, expect, it } from 'vitest';
import { computeSummary } from '@/engine/summary';
import { buildEpilogue } from '@/engine/endings';
import { content, findSeed, run, themes } from './helpers';

const sum = (s: Parameters<typeof computeSummary>[0]) => computeSummary(s, 'asp_workshop', 'p_caregiver');

const SUPPORT_PATH = {
  hidamari_checkin: 'check_in',
  decide_to_tell: 'tell_supporter',
  supporter_response: 'plan_together',
  ask_share_consent: 'consent_yes',
  resource_search: 'search',
  caregiver_overtime: 'decline_overtime',
};

describe('分岐の再現', () => {
  it('表明なし: 誰にも話さない', async () => {
    const s = run('child', {
      decide_to_tell: 'stay_silent',
      caregiver_notice: 'let_it_be',
      supporter_notice: 'leave_alone',
      second_chance: 'keep_silent',
    });
    const x = sum(s);
    expect(x.expressed).toBe(false);
    expect(x.realized).toBe(false);
    expect(await themes(s)).toContain('unspoken');
  });

  it('考慮なし: 話したが「無理」だけが返る（声が届かない）', async () => {
    const s = run('child', { decide_to_tell: 'tell_caregiver', caregiver_response: 'refuse_cost', retry_ask: 'give_up' });
    const x = sum(s);
    expect(x.expressed && x.received).toBe(true);
    expect(x.dismissed).toBe(true);
    expect(x.voice_respected).toBe(false);
    expect(await themes(s)).toContain('unheard');
  });

  it('大人による書き換え', async () => {
    const s = run('child', { decide_to_tell: 'tell_caregiver', caregiver_response: 'redirect_study', retry_ask: 'give_up' });
    expect(sum(s).rewritten).toBe(true);
    // 原文と解釈が別々に残っている
    const v = s.voiceRecords.find((r) => r.to === 'p_caregiver')!;
    expect(v.content).toContain('美術講座');
    expect(v.interpretations[0]!.rewritten).toBe(true);
    expect(await themes(s)).toContain('someone_decided');
  });

  it('資源不足: 届き考慮されたが、制度の枠がなく実現しない', async () => {
    const s = run('child', { ...SUPPORT_PATH, family_meeting: 'decline_explained' }, { chance: { grant_slots: false } });
    const x = sum(s);
    expect(x.considered && x.explained).toBe(true);
    expect(x.resource_shortage).toBe(true);
    expect(x.realized).toBe(false);
    expect(x.voice_respected).toBe(true);
    expect(await themes(s)).toEqual(expect.arrayContaining(['heard_but', 'chosen_future']));
  });

  it('考慮され実現する: 本人の同意のもと支援者と家族が制度につなぐ', async () => {
    const s = run('child', { ...SUPPORT_PATH, family_meeting: 'apply_grant' }, { chance: { grant_slots: true } });
    const x = sum(s);
    expect(x.realized && x.voice_respected && x.plan_created).toBe(true);
    expect(x.consent_bypassed).toBe(false);
    expect(await themes(s)).toEqual(expect.arrayContaining(['together', 'small_dream', 'chosen_future']));
  });

  it('伝達の失敗（約束のみ）', async () => {
    const s = run('child', {
      hidamari_checkin: 'check_in',
      decide_to_tell: 'tell_supporter',
      supporter_response: 'promise_later',
      promise_check: 'drop',
    });
    expect(sum(s).promise_dropped).toBe(true);
    expect(sum(s).realized).toBe(false);
    expect(await themes(s)).toContain('promised');
  });

  it('支援中断', async () => {
    const s = run('child', { ...SUPPORT_PATH, resource_search: 'postpone', resource_search_retry: 'suspend_support' });
    expect(sum(s).plan_suspended).toBe(true);
    expect(await themes(s)).toContain('interrupted');
  });

  it('希望の変更と、変更が尊重されないこと', async () => {
    const s = run(
      'child',
      { ...SUPPORT_PATH, family_meeting: 'apply_grant', after_summer: 'change_mind', change_response: 'push_back' },
      { chance: { grant_slots: true } },
    );
    const x = sum(s);
    expect(x.aspiration_changed).toBe(true);
    expect(x.change_not_respected).toBe(true);
    expect(await themes(s)).toContain('changed');
  });
});

describe('希望の実現と意見の尊重は独立に判定される', () => {
  it('実現したが、本人の同意なく話が進んだ → 実現○・尊重×', () => {
    const seed = findSeed((s) => s.households.h_main!.money >= 13200);
    const s = run(
      'child',
      {
        hidamari_checkin: 'check_in',
        decide_to_tell: 'tell_supporter',
        supporter_response: 'call_family',
        caregiver_response: 'listen',
        caregiver_money: 'pay',
        caregiver_overtime: 'decline_overtime',
      },
      { seed },
    );
    const x = sum(s);
    expect(x.realized).toBe(true);
    expect(x.consent_bypassed).toBe(true);
    expect(x.voice_respected).toBe(false);
    const epi = buildEpilogue(content, s, 'child');
    expect(epi.themes.map((t) => t.id)).toContain('decided_elsewhere');
  });

  it('実現しなかったが、考慮され説明された → 実現×・尊重○', () => {
    const s = run('child', { ...SUPPORT_PATH, family_meeting: 'decline_explained' }, { chance: { grant_slots: true } });
    const x = sum(s);
    expect(x.realized).toBe(false);
    expect(x.voice_respected).toBe(true);
  });
});

describe('3視点が同じ世界を共有する', () => {
  it('同じ seed・同じ台本なら、どの視点で遊んでも世界の履歴は同じ', () => {
    const script = { ...SUPPORT_PATH, family_meeting: 'apply_grant' };
    const a = run('child', script, { chance: { grant_slots: true } });
    const b = run('caregiver', script, { chance: { grant_slots: true } });
    const c = run('supporter', script, { chance: { grant_slots: true } });
    const ids = (s: typeof a) => s.history.map((h) => `${h.day}:${h.event}:${h.choice}`);
    expect(ids(b)).toEqual(ids(a));
    expect(ids(c)).toEqual(ids(a));
    expect(b.flags.sort()).toEqual(a.flags.sort());
  });
});

describe('作品ごとの体験が次の場面につながる', () => {
  it('自分の手で試したことは、話すか決める場面で本人だけが思い出す', async () => {
    const { WORKS } = await import('@/content');
    for (const c of WORKS) {
      const discover = c.events.poster ? 'poster' : 'discover';
      const s = run('child', { [discover]: 'try_it', decide_to_tell: 'stay_silent' }, { c });
      const memory = c.events.decide_to_tell!.narrative.child;
      if (!Array.isArray(memory)) throw new Error('場面の分岐が必要');
      const text = memory[0]!.text;
      const scene = s.history.find(h => h.event === 'decide_to_tell')!;
      expect(s.flags).toContain('tried_activity');
      expect(scene.texts.child).toContain(text);
      expect(scene.texts.caregiver ?? '').not.toContain(text);
      expect(scene.texts.supporter ?? '').not.toContain(text);
    }
  });
});
