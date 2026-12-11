'use client';
import type { RefObject } from 'react';
import { RightsMoment, rightsMoment } from './RightsMoment';
import { CONTENT } from '@/content';
import { projectFor, type ProjectedLogEntry } from '@/engine/projection';
import { childName, formatMoney, renderText, seasonOf } from '@/engine/text';
import type { WorldState } from '@/engine/types';
import { ROLE_HEX, stageOfEntry } from '@/visual/entries';
import { lookForRole } from '@/visual/Figure';
import { decisionLabel, decisionsVisibleTo, SceneStage, voicesVisibleTo } from '@/visual/Stage';
import { Story, type Speaker } from './Story';

/** 相手の行動の記録なら、その人を吹き出しの話し手にする。自分や出来事の記録では話し手を決めない。 */
export function speakerOf(entry: ProjectedLogEntry): Speaker {
  if (entry.mine || !entry.actorRole || !entry.actorName) return null;
  return { name: entry.actorName, hex: ROLE_HEX[entry.actorRole], look: lookForRole(entry.actorRole, entry.actorName) };
}

const TONE_STYLE = {
  warm: 'bg-[#fde4d6] text-[#8a3b17]',
  calm: 'bg-[#e2eef3] text-[#2f5f73]',
  wait: 'bg-[#f6ecd2] text-[#7a5a1c]',
  cold: 'bg-[#e9e7e4] text-[#55514c]',
  shift: 'bg-[#ece5f4] text-[#5a4580]',
} as const;

/**
 * 選んだあとに起きたことを、次の場面の前に一件ずつ見せる枠。
 * 「あなたの選択」→「相手の返事」→（最後に）この出来事で変わったこと、の順。
 */
export function ResultFrame({
  entry,
  state,
  before,
  batch,
  last,
  headingRef,
  onNext,
}: {
  entry: ProjectedLogEntry;
  state: WorldState;
  before: WorldState | null;
  batch: ProjectedLogEntry[];
  last: boolean;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onNext: () => void;
}) {
  const ev = CONTENT.events[entry.event];
  const stage = stageOfEntry(entry.event, entry.choice);
  const voices = voicesVisibleTo(state, state.playerId, entry.event, entry.day);
  const decisions = decisionsVisibleTo(state, state.playerId, entry.event, entry.day);
  const idx = batch.findIndex((e) => e.seq === entry.seq);
  const afterMine = batch.slice(0, Math.max(idx, 0)).some((e) => e.mine);
  // 「返事」と呼ぶのは、自分が選んだあとに、相手が自分に向けて何かを決めた・伝えたときだけ。
  const me = state.playerId;
  const responded = afterMine && (decisions.some((d) => d.by !== me) || voices.some((v) => v.by !== me && v.to === me));

  // 自分の選択の記録は「▶ 選んだこと」より後ろ（選んだ結果）だけを見せる。場面の文章はもう読んでいる。
  const paras = entry.text.split('\n\n');
  const pickAt = paras.findIndex((p) => p.startsWith('▶ '));
  const isMyPick = entry.mine && pickAt >= 0;
  const title = isMyPick ? paras[pickAt]!.slice(2) : (ev?.title ?? '');
  const body = isMyPick ? paras.slice(pickAt + 1).join('\n\n') : entry.text;
  const speaker = speakerOf(entry);
  const moment = rightsMoment(entry, state.role);

  const hex = isMyPick ? ROLE_HEX[state.role] : speaker ? speaker.hex : '#6b645c';
  const badge = isMyPick
    ? ev?.forced
      ? '選べない出来事'
      : 'あなたの選択'
    : speaker
      ? `${speaker.name}の${responded ? '返事' : '様子'}`
      : 'できごと';
  const nextLabel = !last ? '次へ' : state.ended ? `この${seasonOf(CONTENT)}の終わりへ` : '次の場面へ';

  return (
    <section aria-labelledby="scene-h" data-scene={responded ? 'dialogue' : 'journal'} className="story-scene overflow-hidden rounded-xl border-2 bg-white" style={{ borderColor: hex }}>
      {stage && (
        <SceneStage content={CONTENT} state={state} info={{ stage, day: entry.day }} viewer={state.role} voices={voices} decisions={decisions} />
      )}
      <div className="p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full px-3 py-0.5 text-sm font-bold text-white" style={{ backgroundColor: hex }}>
            {badge}
          </span>
          <span className="text-xs text-muted">{entry.date}</span>
          {batch.length > 1 && idx >= 0 && (
            <span className="ml-auto text-xs text-muted" aria-label={`${batch.length}件中${idx + 1}件目`}>
              {idx + 1} / {batch.length}
            </span>
          )}
        </div>
        <h2 id="scene-h" ref={headingRef} tabIndex={-1} className="mt-2 font-serif text-2xl font-bold">
          {title}
        </h2>

        {decisions.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-2" aria-label="決めたこと">
            {decisions.map((d, i) => {
              const l = decisionLabel(d);
              const who = d.by === state.playerId ? 'あなた' : renderText(state.people[d.by]?.name ?? '', state, CONTENT);
              return (
                <li key={i} className={`rounded-full px-3 py-0.5 text-sm font-bold ${TONE_STYLE[l.tone]}`}>
                  {who}：{l.text}
                </li>
              );
            })}
          </ul>
        )}

        <div className="mt-3 text-[1.05rem]">
          <Story text={body} bubbles speaker={speaker} />
        </div>

        {moment && <RightsMoment moment={moment} label="この場面から子どもの権利を考える" />}
        {last && <Changes before={before} state={state} />}

        <button
          className="mt-6 w-full rounded-lg bg-ink px-4 py-3 font-bold text-white hover:opacity-90"
          onClick={onNext}
        >
          {nextLabel} ▶
        </button>
      </div>
    </section>
  );
}

/** 直前の選択から変わったこと（自分の視点で知りえるものだけ）。 */
function Changes({ before, state }: { before: WorldState | null; state: WorldState }) {
  if (!before) return null;
  const a = projectFor(CONTENT, before, state.role);
  const b = projectFor(CONTENT, state, state.role);
  const items: { text: string; up?: boolean }[] = [];

  for (const r of b.relations) {
    const old = a.relations.find((x) => x.name === r.name);
    if (old && old.level !== r.level) items.push({ text: `${r.name}との距離が${r.level > old.level ? '近づいた' : '少し遠のいた'}`, up: r.level > old.level });
  }
  if (b.me.hours < a.me.hours) items.push({ text: `時間を${a.me.hours - b.me.hours}時間使った` });
  if (a.money !== null && b.money !== null && a.money !== b.money) {
    const d = b.money - a.money;
    items.push({ text: `この${seasonOf(CONTENT)}に使えるお金 ${d > 0 ? '+' : '−'}${formatMoney(CONTENT, Math.abs(d))}` });
  }
  for (const asp of b.aspirations) {
    const old = a.aspirations.find((x) => x.id === asp.id);
    if (!old) items.push({ text: asp.how === '自分の希望' ? `気持ちが形になった：${asp.text}` : `希望を知った：${asp.text}` });
    else if (asp.status && old.status !== asp.status) items.push({ text: `希望：${asp.status}` });
  }
  for (const k of b.knowledge) {
    if (!a.knowledge.some((x) => x.fact === k.fact)) items.push({ text: `知った：${k.text}` });
  }

  if (items.length === 0) return null;
  return (
    <div className="para-in mt-5 rounded-lg bg-paper p-3 text-sm" style={{ animationDelay: '0.6s' }}>
      <p className="font-bold">この出来事で変わったこと</p>
      <ul className="mt-1 space-y-1">
        {items.map((it, i) => (
          <li key={i} className="flex gap-2">
            <span aria-hidden="true" className={it.up === undefined ? 'text-muted' : it.up ? 'text-[#2f8a5a]' : 'text-[#a3522f]'}>
              {it.up === undefined ? '・' : it.up ? '▲' : '▼'}
            </span>
            {it.text}
          </li>
        ))}
      </ul>
    </div>
  );
}
