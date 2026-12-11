'use client';
import { useEffect, useRef } from 'react';
import { CONTENT } from '@/content';
import { WorkActivity } from '@/visual/WorkActivity';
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
  const work = CONTENT.scenario.work;
  const intro = work.roles_intro[state.role];
  return (
    <section aria-labelledby="premise-h" className="fade-up mx-auto max-w-3xl rounded-xl border-2 border-ink bg-white p-5 sm:p-7">
      <p className="text-xs tracking-widest text-muted">はじまる前に・{ROLE_LABEL[state.role]}の視点</p>
      <h2 id="premise-h" ref={headingRef} tabIndex={-1} className="mt-1 font-serif text-3xl font-bold">
        この{season}の前提
      </h2>
      <div className="mt-4 overflow-hidden rounded-xl border border-line">
        <WorkActivity work={state.scenarioId} />
        <div className="p-4">
          <p className="text-sm text-muted">{work.country_name}　{work.tagline}</p>
          <span className="sr-only">生まれた国は{work.country_name}です。</span>
          <h3 className="font-serif text-2xl font-bold">{CONTENT.scenario.title}</h3>
          <p className="mt-1">あなたは<strong>{intro.who}</strong>。{intro.desc}</p>
        </div>
      </div>

      <p className="mt-4">
        ここにあることは、<strong>あなたが選んだものではありません</strong>。国も物語も、世界のたね「{state.seed}」で決まりました。
      </p>

      <ul className="mt-5 grid gap-3 sm:grid-cols-2">
        {items.map((p) => (
          <li
            key={p.id}
            className="flex items-start gap-3 rounded-xl border-2 bg-paper/50 p-3"
            style={{ borderColor: `${hex}55` }}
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

      <div className="mt-5 space-y-3">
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
