'use client';
import { useEffect, useRef, useState } from 'react';
import { CONTENT, WORKS } from '@/content';
import { useReducedMotion } from '@/components/Motion';
import { premiseFor, ROLE_LABEL } from '@/engine/projection';
import { seasonOf } from '@/engine/text';
import type { WorldState } from '@/engine/types';
import { ROLE_HEX } from '@/visual/entries';
import { LockIcon, PremiseIcon } from '@/visual/PremiseIcon';

/**
 * はじまる前に「この夏の前提」を一枚ずつ見せる。
 * どれも本人が選んだものではない（世界のたねで決まる）。出やすさはゲーム上の仮定で、統計ではない。
 */
export function PremiseIntro({ state, onStart }: { state: WorldState; onStart: () => void }) {
  const items = premiseFor(CONTENT, state, state.role);
  const season = seasonOf(CONTENT);
  const hex = ROLE_HEX[state.role];
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => headingRef.current?.focus(), []);
  const reduce = useReducedMotion();
  const work = CONTENT.scenario.work;
  const intro = work.roles_intro[state.role];
  const spun = useCountryRoulette(work.country_name, reduce);
  const step = 0.35;
  const base = reduce ? 0.3 : 2.1;
  const after = base + items.length * step;
  return (
    <section aria-labelledby="premise-h" className="fade-up mx-auto max-w-3xl rounded-xl border-2 border-ink bg-white p-5 sm:p-7">
      <p className="text-xs tracking-widest text-muted">はじまる前に・{ROLE_LABEL[state.role]}の視点</p>
      <h2 id="premise-h" ref={headingRef} tabIndex={-1} className="mt-1 font-serif text-3xl font-bold">
        この{season}の前提
      </h2>
      <div className="mt-4 grid gap-3 rounded-xl bg-paper/60 p-4 sm:grid-cols-[auto_1fr] sm:items-center">
        <div className="text-center">
          <p className="text-xs text-muted">生まれた国</p>
          <p
            aria-live="off"
            className={`min-w-[7rem] font-serif text-3xl font-bold ${spun.done ? 'stamp' : 'opacity-70'}`}
            style={{ color: hex }}
          >
            {spun.name}
          </p>
          <p className="sr-only">生まれた国は{work.country_name}です。</p>
        </div>
        <div className="para-in" style={{ animationDelay: `${reduce ? 0 : 1.3}s` }}>
          <p className="font-bold">
            『{CONTENT.scenario.title}』<span className="ml-1 text-sm font-normal text-muted">{work.tagline}</span>
          </p>
          <p className="mt-1">
            あなたは<strong>{intro.who}</strong>。{intro.desc}
          </p>
        </div>
      </div>

      <p className="mt-4">
        ここにあることは、<strong>あなたが選んだものではありません</strong>。国も物語も、世界のたね「{state.seed}」で決まりました。
      </p>

      <ul className="mt-5 grid gap-3 sm:grid-cols-2">
        {items.map((p, i) => (
          <li
            key={p.id}
            className="card-flip flex items-start gap-3 rounded-xl border-2 bg-paper/50 p-3"
            style={{ animationDelay: `${base + i * step}s`, borderColor: `${hex}55` }}
          >
            <PremiseIcon kind={p.icon} color={hex} />
            <div className="min-w-0">
              <p className="leading-relaxed">{p.text}</p>
              {p.odds && (
                <p className="mt-1 inline-block rounded-full bg-white px-2 py-0.5 text-xs text-muted ring-1 ring-line">
                  {p.odds}の前提
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>

      <div className="para-in mt-5 space-y-3" style={{ animationDelay: `${after}s` }}>
        <p className="text-xs text-muted">「3回に1回」などは、このゲームでその前提が出る割合です（ゲーム上の仮定で、統計ではありません）。</p>
        <div className="flex items-start gap-3 rounded-lg bg-stone-100 p-3 text-sm">
          <LockIcon size={22} className="mt-0.5" />
          <p>
            {season}のあいだにも、<strong>自分では選べない出来事</strong>が起きます。錠前の印がついた場面では、受けとめることしかできません。前提によって、選べない選択肢が出てくることもあります。
          </p>
        </div>
        <button
          className="w-full rounded-lg border-2 border-ink bg-ink px-4 py-3 text-lg font-bold text-white transition hover:opacity-90 sm:w-auto sm:px-8"
          onClick={onStart}
        >
          この{season}をはじめる
        </button>
      </div>
    </section>
  );
}

/** 国名がくるくる回って止まる。動きを減らす設定のときは、はじめから止まっている。 */
function useCountryRoulette(target: string, reduce: boolean) {
  const [i, setI] = useState(0);
  const [done, setDone] = useState(false);
  const names = [...new Set(WORKS.map((w) => w.scenario.work.country_name))];
  useEffect(() => {
    if (reduce || names.length < 2) {
      setDone(true);
      return;
    }
    let n = 0;
    const timers: number[] = [];
    // だんだん遅くなる
    const delays = [60, 60, 70, 80, 90, 110, 130, 160, 200, 250];
    let t = 0;
    delays.forEach((d) => {
      t += d;
      timers.push(window.setTimeout(() => setI(++n), t));
    });
    timers.push(window.setTimeout(() => setDone(true), t + 120));
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce]);
  return { name: done ? target : names[i % names.length]!, done };
}
