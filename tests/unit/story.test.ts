/** 物語の追加分（友だち・日常・結び）の検証。 */
import { describe, expect, it } from 'vitest';
import { projectFor } from '@/engine/projection';
import { content, run } from './helpers';

const strip = (t: string) => t.replace(/\{[^}]+\}/g, '');

describe('物語の書き方のきまり', () => {
  it('行動した人だけが見る結果文の書き出しは、ほかの人の観察文や本文に出てこない（全選択肢）', () => {
    for (const ev of Object.values(content.events)) {
      for (const ch of ev.choices) {
        if (!ch.result) continue;
        const head = strip(ch.result).slice(0, 12);
        for (const [role, t] of Object.entries(ch.observed)) expect(strip(t ?? ''), `${ev.id}.${ch.id} → ${role}`).not.toContain(head);
      }
    }
  });

  it('「今月」は使わない（お金は月ごとに戻らない）', () => {
    expect(JSON.stringify(content)).not.toContain('今月');
  });
});

describe('友だちのミオと日常', () => {
  it('帰り道でミオに話すと、言葉にする練習になり、本文にも反映される', () => {
    const s = run('child', { poster: 'take_form', walk_home: 'tell_mio', decide_to_tell: 'stay_silent' });
    expect(s.flags).toContain('practiced_saying');
    const log = projectFor(content, s, 'child').log.map((e) => e.text).join('\n');
    expect(log).toContain('だめって言われたら、そのとき考えればいいじゃん');
  });

  it('養育者が昔の話をすると、ハルにも伝わり、関係が近くなる', () => {
    // 関係の近さは上限（5）があるので、ほかに近づく出来事の少ない夏で比べる
    const quiet = { breakfast: 'hurry', decide_to_tell: 'stay_silent', second_chance: 'keep_silent', festival: 'work_shift' };
    const before = run('child', { ...quiet, caregiver_memory: 'keep_it' }).relationships.find((r) => r.from === 'p_child' && r.to === 'p_caregiver')!.trust;
    const s = run('child', { ...quiet, caregiver_memory: 'tell_past' });
    expect(s.flags).toContain('shared_past');
    expect(s.relationships.find((r) => r.from === 'p_child' && r.to === 'p_caregiver')!.trust).toBeGreaterThan(before);
    expect(projectFor(content, s, 'child').log.map((e) => e.text).join('\n')).toContain('行きたい学校があった');
  });

  it('短冊に絵のことを書いても、それは「誰かに伝えた」ことにはならない（届け先のない声）', () => {
    const s = run('child', { decide_to_tell: 'stay_silent', second_chance: 'keep_silent', tanabata: 'wish_drawing' });
    const v = s.voiceRecords.find((x) => x.method === 'written')!;
    expect(v.to).toBeNull();
    expect(s.history.some((h) => h.event === 'ending')).toBe(true);
  });
});

describe('夏の結び（最後の場面）', () => {
  const finalText = (role: 'child' | 'caregiver' | 'supporter', script: Record<string, string>) =>
    projectFor(content, run(role, script), role).log.find((e) => e.event === 'ending')!.text;

  it('話さなかった夏は、話さなかったことを本人の選択として結ぶ', () => {
    expect(finalText('child', { decide_to_tell: 'stay_silent', second_chance: 'keep_silent' })).toContain('言わなかったのは、自分で決めたことだ');
  });

  it('希望が変わった夏は、新しい「やってみたい」で結ぶ', () => {
    expect(finalText('child', { after_summer: 'change_mind' })).toContain('スティック');
  });

  it('養育者・支援者の結びは、その人が知っていることだけで書かれる', () => {
    const cg = finalText('caregiver', { decide_to_tell: 'stay_silent', second_chance: 'keep_silent', caregiver_notice: 'let_it_be', caregiver_memory: 'keep_it' });
    expect(cg).toContain('スケッチブックが一冊増えていた');
    expect(cg).not.toContain('講座');
  });
});
