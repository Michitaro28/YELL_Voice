'use client';
import Link from 'next/link';
import { useState } from 'react';
import type { Role } from '@/schemas/content';
import { RightsMoment, rightsMoment } from './RightsMoment';
import { randomSeed } from '@/engine/rng';
import { CONTENT, WORKS } from '@/content';
import { buildEpilogue, buildReflection } from '@/engine/endings';
import { projectFor, ROLE_LABEL } from '@/engine/projection';
import { computeSummary, type Summary } from '@/engine/summary';
import { deciderOf } from '@/engine/conditions';
import { exportJson, newSaveId, toSaveRecord } from '@/persistence/saves';
import { currentDigest, useGame, type TimelineDigest } from '@/stores/game';
import { calendarMarks, ROLE_HEX, stageOfEntry } from '@/visual/entries';
import { speakerOf } from './ResultFrame';
import { RealityCards } from './Reality';
import { evalCondition } from '@/engine/conditions';
import { decisionsVisibleTo, SceneStage, voicesVisibleTo } from '@/visual/Stage';
import { Face, lookForRole } from '@/visual/Figure';
import { childName, formatMoney, renderText, seasonOf } from '@/engine/text';
import { VoiceJourney } from '@/visual/VoiceJourney';
import { SummerCalendar } from '@/visual/Widgets';
import { downloadText } from './download';
import { HopeCard, PeopleRow, Reveal, StatsCard, Subtitles, ThemeCard } from './EndingParts';
import { Story } from './Story';

type Tab = 'epilogue' | 'other' | 'reflection' | 'whatif';

export function Ending() {
  const state = useGame((s) => s.state)!;
  const previous = useGame((s) => s.previous);
  const whatIf = useGame((s) => s.whatIf);
  const start = useGame((s) => s.start);
  const saveMode = useGame((s) => s.saveMode);
  const startError = useGame((s) => s.startError);
  const quit = useGame((s) => s.quit);
  const notice = useGame((s) => s.notice);
  const clearNotice = useGame((s) => s.clearNotice);
  const [tab, setTab] = useState<Tab>('epilogue');
  const [otherRole, setOtherRole] = useState<Role>(state.role === 'child' ? 'caregiver' : 'child');

  const epi = buildEpilogue(CONTENT, state, state.role);
  const summary = computeSummary(state, CONTENT.scenario.focus_aspiration, deciderOf(CONTENT));
  const focus = state.aspirations.find((a) => a.id === CONTENT.scenario.focus_aspiration);
  // 最後の場面（作品の ending_stage）。子どもの希望を知っていた人が、そばに並ぶ（エンディングでは全体を明かす）。
  const knewHope = Object.values(state.people)
    .filter((p) => p.role !== 'child' && state.knowledge.some((k) => k.person === p.id && k.fact === CONTENT.scenario.focus_aspiration))
    .map((p) => p.id);
  const child = Object.values(state.people).find((p) => p.role === 'child')!.id;
  const friend = CONTENT.scenario.work.friend;
  const finalStage = {
    place: CONTENT.scenario.work.ending_stage.place,
    time: CONTENT.scenario.work.ending_stage.time,
    // あなた自身も、かならずその場にいる
    cast: [...new Set([child, ...knewHope, state.playerId])],
    // 仲よくなった友だち（作品の friend）も、そばにいる
    extras: friend && state.flags.includes(friend.flag) ? (['friend'] as const).slice() : [],
  };
  const myView = projectFor(CONTENT, state, state.role);
  const name = childName(CONTENT, state);
  const season = seasonOf(CONTENT);
  // 最後の場面の本文。あなたの視点で見た、この季節の結び。
  const moments = myView.log.flatMap((entry) => {
    const moment = rightsMoment(entry, state.role);
    return moment ? [{ entry, moment }] : [];
  });
  const finalText = myView.log.findLast((e) => e.event === 'ending')?.text;
  const ref = buildReflection(CONTENT, state);
  // 現実の統計・実践のカード（この夏に起きたことに関係するものだけ）
  const realityCards = CONTENT.reality.filter((c) => c.placement.includes('ending') && (!c.country || c.country === CONTENT.scenario.country) && (!c.show_when || evalCondition(c.show_when, state, CONTENT)));
  const lookByName = (name: string) => {
    const p = Object.values(state.people).find((x) => renderText(x.name, state, CONTENT) === name);
    return p ? lookForRole(p.role as Role, name) : ('guardian' as const);
  };

  const tabs: [Tab, string][] = [
    ['epilogue', 'エピローグ'],
    ['other', '別の視点で見る'],
    ['reflection', '振り返り'],
    ['whatif', 'もしも'],
  ];

  return (
    <div className="space-y-6">
      <h1 className="rise text-center font-serif text-3xl font-bold sm:text-4xl">この{season}の終わりに</h1>
      <div className="rise mx-auto max-w-3xl" style={{ animationDelay: '0.15s' }}>
        <div className="overflow-hidden rounded-2xl border border-line">
          <SceneStage content={CONTENT} state={state} info={{ stage: finalStage, day: CONTENT.scenario.end_day }} viewer={state.role} />
        </div>
        {finalText && <Subtitles text={finalText} color={ROLE_HEX[state.role]} />}
      </div>
      <Reveal>
        <PeopleRow state={state} relations={myView.relations} knewHope={knewHope} />
      </Reveal>
      {notice && (
        <p role="status" className="flex justify-between rounded bg-amber-50 p-3 text-sm">
          {notice}
          <button onClick={clearNotice} className="underline">
            閉じる
          </button>
        </p>
      )}

      <div role="tablist" aria-label="エンディングの表示" className="flex flex-wrap justify-center gap-2 rounded-full bg-white p-1.5">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            role="tab"
            id={`tab-${id}`}
            aria-selected={tab === id}
            aria-controls={`panel-${id}`}
            className={`rounded-full px-4 py-2 text-sm font-bold transition ${tab === id ? 'bg-ink text-white' : 'text-muted hover:bg-paper'}`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === 'epilogue' && (
          <div className="space-y-5">
            <Reveal>
              <VoiceJourney summary={summary} color={ROLE_HEX.child} name={name} season={season} />
            </Reveal>
            <div className="grid gap-4 md:grid-cols-2">
              <Reveal className="h-full">
                <HopeCard status={focus?.status} line={epi.realizationLine} />
              </Reveal>
              <Reveal className="h-full" delay={0.15}>
                <StatsCard state={state} days={new Set(myView.log.map((e) => e.day)).size} />
              </Reveal>
            </div>
            <p className="text-center text-xs text-muted">「声が届いたか」と「希望がかなったか」は、べつべつに見ています。</p>
            <Reveal>
              <figure className="rounded-2xl bg-white p-4">
                <figcaption className="mb-2 font-serif text-lg font-bold">あなたが見た、この{season}</figcaption>
                <SummerCalendar content={CONTENT} today={CONTENT.scenario.end_day} role={state.role} marks={calendarMarks(myView)} ended />
              </figure>
            </Reveal>
            <h2 className="pt-2 text-center font-serif text-2xl font-bold">それから</h2>
            <ul className="space-y-4">
              {epi.themes.map((t, i) => (
                <li key={t.id}>
                  <Reveal delay={i * 0.1}>
                    <ThemeCard id={t.id} title={t.title} text={t.text} reflection={t.reflection} color={ROLE_HEX[state.role]} />
                  </Reveal>
                </li>
              ))}
            </ul>
            <div className="pt-4">
              <RealityCards
                cards={realityCards}
                heading="ゲームの外の、ほんとうのこと"
                lead={`${name}の物語は架空です。でも、似たことは現実にも起きています。`}
              />
            </div>
          </div>
        )}

        {tab === 'other' && (
          <div className="space-y-4">
            <p className="text-sm text-muted">
              同じ出来事を、別の立場から見た記録です（架空の人物の物語をふり返るための機能です）。
            </p>
            <div className="flex flex-wrap gap-2">
              {(['child', 'caregiver', 'supporter'] as const).map((r) => (
                <button
                  key={r}
                  aria-pressed={otherRole === r}
                  className={`rounded border px-3 py-1 text-sm ${otherRole === r ? 'border-ink bg-white font-bold' : 'border-line'}`}
                  onClick={() => setOtherRole(r)}
                >
                  {ROLE_LABEL[r]}
                  {r === state.role && '（あなた）'}
                </button>
              ))}
            </div>
            <OtherView role={otherRole} />
          </div>
        )}

        {tab === 'reflection' && (
          <div className="space-y-6">
            <section>
              <h2 className="font-serif text-xl font-bold">自分が見た場面から、子どもの権利を考える</h2>
              {moments.length === 0 && <p className="mt-2 text-sm">子どもが話したくなったとき、身近にどんな相手がいたらよいでしょう。下の「転機」から、その人が声をかけられそうな場面を探してみてください。</p>}
              {moments.map(({ entry, moment }) => (
                <RightsMoment key={entry.seq} moment={moment} label={entry.date + '　' + moment.title} excerpt={entry.text} />
              ))}
            </section>
            <section>
              <h2 className="font-bold">転機</h2>
              <ol className="mt-2 space-y-2 border-l-4 border-line pl-4 text-sm">
                {ref.turningPoints.map((t, i) => (
                  <li key={i} className="relative rounded-2xl bg-white p-3">
                    <span className="absolute -left-[1.6rem] top-4 h-3 w-3 rounded-full border-2 border-white bg-ink" aria-hidden="true" />
                    <span className="text-xs text-muted">
                      {t.date}・{t.actor}
                    </span>
                    <p>{t.text}</p>
                    {t.reasons.length > 0 && <p className="text-xs text-muted">背景：{t.reasons.join('／')}</p>}
                  </li>
                ))}
              </ol>
            </section>
            <section>
              <h2 className="font-bold">誰が、何を知っていたか</h2>
              <div className="mt-2 grid gap-3 sm:grid-cols-3">
                {ref.whoKnew.map((w) => (
                  <div key={w.person} className="rounded-2xl bg-white p-3 text-sm">
                    <div className="flex items-center gap-2">
                      <Face look={lookByName(w.person)} className="h-10 w-10" />
                      <h3 className="font-bold">{w.person}</h3>
                    </div>
                    {w.items.length === 0 ? (
                      <p className="text-muted">特になし</p>
                    ) : (
                      <ul className="mt-1 list-disc pl-4">
                        {w.items.map((x, i) => (
                          <li key={i}>{x}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </section>
            <section>
              <h2 className="font-bold">残った障壁・届かなかった理由</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                {ref.barriers.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
            </section>
          </div>
        )}

        {tab === 'whatif' && (
          <div className="space-y-4">
            <p className="text-sm">
              同じ世界（たね：<code>{state.seed}</code>）で、もう一度はじめます。これは別のタイムラインで、いまの物語は書き換えません。
            </p>
            <p className="text-xs text-muted">
              ゲーム上の比較です。現実の政策の効果や、だれかの未来を予測するものではありません。
            </p>
            <div className="flex flex-wrap gap-2">
              {(['child', 'caregiver', 'supporter'] as const).map((r) => (
                <button key={r} className="rounded border-2 border-ink px-4 py-2 font-bold" onClick={() => whatIf(r)}>
                  {ROLE_LABEL[r]}の視点でやり直す
                </button>
              ))}
            </div>
            {previous && <Compare a={previous} b={currentDigest(state)} />}
          </div>
        )}
      </div>

      {previous && tab !== 'whatif' && (
        <p className="text-sm">
          前回のタイムラインとの比べ方は「もしも」タブで見られます。
        </p>
      )}

      <section className="rounded-2xl border border-line bg-white p-5">
        <h2 className="font-serif text-xl font-bold">次は、どの物語へ？</h2>
        <p className="mt-1 text-sm">同じ世界を別の人として体験するには「もしも」へ。別の国を選ぶと、新しいたねで物語が始まります。</p>
        <button className="my-3 rounded-full border border-ink px-4 py-2 text-sm font-bold" onClick={() => {
          setTab('whatif');
          document.getElementById('tab-whatif')?.focus();
        }}>「もしも」で視点を選ぶ</button>
        <div className="grid gap-2 sm:grid-cols-2">
          {WORKS.filter((w) => w.scenario.id !== state.scenarioId).map(({ scenario }) => (
            <button key={scenario.id} className="rounded-xl border border-line bg-paper px-4 py-3 text-left hover:border-ink" onClick={() => start(randomSeed(), state.role, saveMode, scenario.id)}>
              <span className="block text-xs text-muted">{scenario.work.country_name}・{ROLE_LABEL[state.role]}の視点</span>
              <strong>{scenario.title}</strong>
            </button>
          ))}
        </div>
        {startError && <p role="alert">{startError}</p>}
      </section>

      <section className="flex flex-wrap items-center gap-4 rounded-2xl border-2 border-ink bg-white p-5">
        <svg viewBox="0 0 48 48" className="h-12 w-12 shrink-0" aria-hidden="true">
          <path d="M24,42 l-16,-15 a9,9 0 0 1 16,-11 a9,9 0 0 1 16,11 z" fill="#f29b6b" />
        </svg>
        <div className="min-w-0 flex-1">
          <p className="font-bold">ゲームの外にも、あなたの人生がある。</p>
          <p className="mt-1 text-sm">話したいこと、やってみたいことがあるとき、相談できる場所があります。</p>
        </div>
        <Link href="/help/" className="rounded-full bg-ink px-5 py-2 font-bold text-white">
          相談先と権利について見る
        </Link>
      </section>

      <div className="flex flex-wrap gap-2 text-sm">
        <button
          className="rounded border border-line px-3 py-2"
          onClick={() => downloadText(`yell-voice-${state.seed}.json`, exportJson(toSaveRecord(state, newSaveId(), 'ファイルに書き出したデータ')))}
        >
          この記録を書き出す
        </button>
        <button className="rounded border border-line px-3 py-2" onClick={quit}>
          はじめの画面にもどる
        </button>
      </div>
    </div>
  );
}

function OtherView({ role }: { role: Role }) {
  const state = useGame((s) => s.state)!;
  const v = projectFor(CONTENT, state, role);
  const epi = buildEpilogue(CONTENT, state, role);
  const pid = Object.values(state.people).find((p) => p.role === role)!.id;
  return (
    <div className="space-y-4">
      <ol className="space-y-3">
        {v.log.map((e) => {
          const stage = stageOfEntry(e.event, e.choice);
          return (
            <li key={e.seq} className="grid gap-3 rounded-2xl bg-white p-3 sm:grid-cols-[220px_1fr]">
              {stage ? (
                <div className="self-start overflow-hidden rounded-lg border border-line">
                  <SceneStage
                    content={CONTENT}
                    state={state}
                    info={{ stage, day: e.day }}
                    viewer={role}
                    voices={voicesVisibleTo(state, pid, e.event, e.day)}
                    decisions={decisionsVisibleTo(state, pid, e.event, e.day)}
                    size="small"
                  />
                </div>
              ) : (
                <div />
              )}
              <div>
                <p className="text-xs text-muted">
                  {e.date}
                  {!e.mine && e.actorName && `・${e.actorName}の様子`}
                </p>
                <Story text={e.text.replace(/^▶ /m, '')} bubbles speaker={speakerOf(e)} />
              </div>
            </li>
          );
        })}
      </ol>
      <div className="rounded-lg border border-line bg-white p-4">
        <h3 className="font-serif text-lg font-bold">{ROLE_LABEL[role]}から見た、それから</h3>
        <ul className="mt-3 space-y-3">
          {epi.themes.map((t) => (
            <li key={t.id}>
              <ThemeCard id={t.id} title={t.title} text={t.text} reflection={t.reflection} color={ROLE_HEX[role]} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

const COMPARE_ROWS: [keyof Summary, string][] = [
  ['expressed', '希望を言葉にした'],
  ['received', '受け止められた'],
  ['considered', '考慮された'],
  ['explained', '理由が説明された'],
  ['consent_bypassed', '本人の同意なく共有された'],
  ['plan_created', '支援計画ができた'],
  ['resource_shortage', '資源が足りなかった'],
  ['realized', '希望が実現した'],
  ['voice_respected', '声が尊重された（過程）'],
];

function Compare({ a, b }: { a: TimelineDigest; b: TimelineDigest }) {
  return (
    <table className="w-full border-collapse bg-white text-sm">
      <caption className="mb-2 text-left font-bold">タイムラインの比較</caption>
      <thead>
        <tr className="border-b border-line">
          <th scope="col" className="p-2 text-left">
            項目
          </th>
          <th scope="col" className="p-2 text-left">
            {a.label}
          </th>
          <th scope="col" className="p-2 text-left">
            {b.label}
          </th>
        </tr>
      </thead>
      <tbody>
        {COMPARE_ROWS.map(([k, label]) => (
          <tr key={k} className="border-b border-line">
            <th scope="row" className="p-2 text-left font-normal">
              {label}
            </th>
            <td className="p-2">
              <YesNo yes={a.summary[k]} />
            </td>
            <td className="p-2">
              <YesNo yes={b.summary[k]} />
            </td>
          </tr>
        ))}
        <tr>
          <th scope="row" className="p-2 text-left font-normal">
            テーマ
          </th>
          <td className="p-2">{a.themes.join('、')}</td>
          <td className="p-2">{b.themes.join('、')}</td>
        </tr>
      </tbody>
    </table>
  );
}

function YesNo({ yes }: { yes: boolean }) {
  return yes ? (
    <span className="inline-flex items-center gap-1 font-bold text-[#2f8a5a]">
      <span aria-hidden="true">●</span>はい
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-muted">
      <span aria-hidden="true">○</span>いいえ
    </span>
  );
}
