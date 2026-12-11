'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { CONTENT } from '@/content';
import { premiseFor, projectFor, ROLE_LABEL, type ProjectedLogEntry, type RoleView } from '@/engine/projection';
import { dayToDate, formatMoney, seasonOf } from '@/engine/text';
import type { WorldState } from '@/engine/types';
import { exportJson, newSaveId, toSaveRecord } from '@/persistence/saves';
import { useGame } from '@/stores/game';
import { calendarMarks, deadlineDay, ROLE_HEX, stageOfEntry } from '@/visual/entries';
import { decisionsVisibleTo, SceneStage, voicesVisibleTo } from '@/visual/Stage';
import { LockIcon, PremiseIcon } from '@/visual/PremiseIcon';
import { HopePlant, HoursPips, LetterIcon, MoneyCoins, SummerCalendar, TrustDots } from '@/visual/Widgets';
import { downloadText } from './download';
import { ResultFrame, speakerOf } from './ResultFrame';
import { useFlash } from './Motion';
import { WorkActivity, hasActivity } from '@/visual/WorkActivity';
import { Story } from './Story';

const ROLE_BORDER = { child: 'border-child', caregiver: 'border-caregiver', supporter: 'border-supporter' } as const;

export function PlayScreen() {
  const state = useGame((s) => s.state)!;
  const pick = useGame((s) => s.pick);
  const quit = useGame((s) => s.quit);
  const notice = useGame((s) => s.notice);
  const clearNotice = useGame((s) => s.clearNotice);
  const saveMode = useGame((s) => s.saveMode);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const seenSeq = useGame((s) => s.seenSeq);
  const batchFrom = useGame((s) => s.batchFrom);
  const before = useGame((s) => s.before);
  const ack = useGame((s) => s.ack);
  const [ackSensitive, setAckSensitive] = useState<string | null>(null);

  const view = projectFor(CONTENT, state, state.role);
  const aw = state.awaiting;
  const ev = aw ? CONTENT.events[aw.event] : undefined;
  const sensitive = ev && (ev.sensitivity === 'moderate' || ev.sensitivity === 'severe') && ackSensitive !== aw?.event;
  // とばす選択肢は、いま実際に選べるときだけ出す（選べないボタンで先へ進めなくならないように）。
  const canSkip = !!ev?.skip_choice && !!aw?.choices.some((c) => c.id === ev.skip_choice && c.available);

  // 選んだあとに起きたこと（自分の視点で見えたもの）を、次の場面の前に一件ずつ見せる。
  const unseen = view.log.filter((e) => e.seq > seenSeq && e.event !== 'ending');
  const current = unseen[0];
  const batch = view.log.filter((e) => e.seq > batchFrom && e.event !== 'ending');
  const read = view.log.filter((e) => e.seq <= seenSeq);

  // 新しい場面・結果が来たら見出しにフォーカスを移し、枠の上端を画面に入れる（読み飛ばしを防ぐ）
  useEffect(() => {
    const h = headingRef.current;
    if (!h) return;
    h.focus({ preventScroll: true });
    const frame = h.closest('section');
    if (frame && frame.getBoundingClientRect().top < 0) frame.scrollIntoView({ block: 'start' });
  }, [current?.seq, aw?.event, aw?.day]);
  const activity = !!aw && hasActivity(state.scenarioId, aw.event);
  const sceneStyle = sensitive || ev?.forced ? 'quiet' : activity ? 'activity' : (ev?.stage?.cast.length ?? 0) > 1 ? 'dialogue' : 'journal';

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-5">
        <div className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border-l-8 ${ROLE_BORDER[state.role]} bg-white px-4 py-2`}>
          <div className="min-w-0 flex-1 text-sm">
            <p>
              <span className="font-bold">{ROLE_LABEL[state.role]}の視点</span>（{view.me.name}）・{view.date}
            </p>
            <SummerProgress day={view.day} role={state.role} />
          </div>
          <div className="flex gap-2 text-sm">
            <button
              className="rounded border border-line px-2 py-1"
              onClick={() => downloadText(`yell-voice-${state.seed}.json`, exportJson(toSaveRecord(state, newSaveId(), 'ファイルに書き出したデータ')))}
            >
              書き出す
            </button>
            <button
              className="rounded border border-line px-2 py-1"
              onClick={() => {
                if (window.confirm(saveMode === 'local' ? '中断します。続きは「保存したデータ」から再開できます。' : '中断します。保存しないモードなので、この続きは消えます。よろしいですか？')) quit();
              }}
            >
              中断する
            </button>
          </div>
        </div>

        {notice && (
          <p role="status" className="flex justify-between rounded bg-amber-50 p-3 text-sm">
            {notice}
            <button onClick={clearNotice} className="underline">
              閉じる
            </button>
          </p>
        )}

        {current ? (
          <ResultFrame
            key={current.seq}
            entry={current}
            state={state}
            before={before}
            batch={batch}
            last={unseen.length === 1}
            headingRef={headingRef}
            onNext={() => ack(current.seq)}
          />
        ) : null}

        {!current && aw && ev && (
          <section aria-labelledby="scene-h" data-scene={sceneStyle} className="story-scene overflow-hidden rounded-xl border-2 border-ink bg-white" key={`${aw.event}-${aw.day}`}>
            {activity && !sensitive ? <WorkActivity work={state.scenarioId} /> : ev.stage && !sensitive && <SceneStage content={CONTENT} state={state} info={{ stage: ev.stage, day: aw.day }} viewer={state.role} />}
            <div className="p-5">
              <p className="text-xs tracking-widest text-muted">{dayToDate(CONTENT, aw.day)}</p>
              <h2 id="scene-h" ref={headingRef} tabIndex={-1} className="font-serif text-2xl font-bold">
                {ev.title}
              </h2>
              {sensitive ? (
                <div className="mt-3 space-y-3">
                  <p>この先には、つらく感じるかもしれない場面があります。読まずにとばしても、不利になることはありません。</p>
                  <div className="flex flex-wrap gap-2">
                    <button className="rounded border border-ink px-4 py-2" onClick={() => setAckSensitive(aw.event)}>
                      読む
                    </button>
                    {canSkip && (
                      <button className="rounded border border-ink px-4 py-2" onClick={() => pick(ev.skip_choice!)}>
                        この場面をとばす
                      </button>
                    )}
                    <Link href="/help/" className="rounded border border-ink px-4 py-2">
                      相談先を見る
                    </Link>
                  </div>
                </div>
              ) : (
                <>
                  {aw.forced && (
                    <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-stone-800 px-3 py-1 text-sm font-bold text-white">
                      <LockIcon size={18} className="lock-shake" color="#fff" />
                      選べない出来事
                    </p>
                  )}
                  <div className="mt-3 text-[1.05rem]">
                    <Story text={aw.text} bubbles />
                  </div>
                  {aw.forced ? (
                    <div className="mt-5 rounded-lg border-2 border-dashed border-stone-400 bg-stone-50 p-4">
                      <p className="text-sm text-muted">この出来事は自分では選べません。このあと、周りにどんな支えがあるかを見ていきましょう。</p>
                      <button
                        className="mt-3 w-full rounded-lg border-2 border-ink bg-white px-4 py-3 text-left font-bold transition hover:bg-paper hover:shadow-md"
                        onClick={() => pick(aw.choices[0]!.id)}
                      >
                        {aw.choices[0]!.label}
                      </button>
                    </div>
                  ) : (
                    <ul className="mt-5 space-y-2">
                      {aw.choices.map((c) => (
                        <li key={c.id}>
                          {c.available ? (
                            <button
                              className="w-full rounded-lg border-2 border-ink px-4 py-3 text-left font-bold transition hover:bg-paper hover:shadow-md"
                              onClick={() => pick(c.id)}
                            >
                              {c.label}
                            </button>
                          ) : (
                            <button
                              className="w-full cursor-not-allowed rounded-lg border-2 border-dashed border-stone-300 bg-stone-100 px-4 py-3 text-left text-muted"
                              disabled
                              aria-describedby={c.reason ? `why-${c.id}` : undefined}
                            >
                              <span className="flex items-start gap-2">
                                <LockIcon size={20} className="mt-0.5" />
                                <span>
                                  <span className="line-through decoration-stone-400">{c.label}</span>
                                  {c.reason && (
                                    <span id={`why-${c.id}`} className="mt-1 block text-sm no-underline">
                                      選べない理由：{c.reason}
                                    </span>
                                  )}
                                </span>
                              </span>
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
            </div>
          </section>
        )}

        {read.length > 0 && (
          <details className="rounded-lg border border-line bg-white p-3 text-sm">
            <summary className="cursor-pointer font-bold">これまでの出来事（{read.length}件・新しい順）</summary>
            <ol className="mt-3 space-y-3">
              {[...read].reverse().map((e) => (
                <LogCard key={e.seq} entry={e} state={state} />
              ))}
            </ol>
          </details>
        )}
      </div>

      <Dashboard view={view} state={state} />
    </div>
  );
}

/** 出来事一件: 小さな場面の絵と文章。声や決定の動きは、その視点で知りえたものだけ。 */
function LogCard({ entry, state }: { entry: ProjectedLogEntry; state: WorldState }) {
  const stage = stageOfEntry(entry.event, entry.choice);
  const voices = voicesVisibleTo(state, state.playerId, entry.event, entry.day);
  const decisions = decisionsVisibleTo(state, state.playerId, entry.event, entry.day);
  return (
    <li className="grid gap-3 rounded-xl bg-paper/60 p-3 sm:grid-cols-[200px_1fr]">
      {stage ? (
        <div className="self-start overflow-hidden rounded-lg border border-line">
          <SceneStage content={CONTENT} state={state} info={{ stage, day: entry.day }} viewer={state.role} voices={voices} decisions={decisions} size="small" />
        </div>
      ) : (
        <div />
      )}
      <div>
        <p className="text-xs text-muted">
          {entry.date}
          {!entry.mine && entry.actorName && `・${entry.actorName}の反応`}
        </p>
        <Story text={entry.text} bubbles speaker={speakerOf(entry)} />
      </div>
    </li>
  );
}

function Dashboard({ view, state }: { view: RoleView; state: WorldState }) {
  const knowsHope = view.aspirations.length > 0;
  return (
    <aside aria-label="あなたの状況" className="space-y-4 text-sm">
      <Panel title={`この${seasonOf(CONTENT)}`}>
        <SummerCalendar content={CONTENT} today={view.day} role={view.role} marks={calendarMarks(view)} deadlineDay={knowsHope ? deadlineDay() : undefined} />
        <p className="mt-2 text-xs text-muted">
          1マスが1日。濃いマスは、あなたの視点で出来事があった日。
          {knowsHope && deadlineDay() !== undefined && <>赤い印は{CONTENT.scenario.work.deadline_label ?? '締切'}（{dayToDate(CONTENT, deadlineDay()!)}）。</>}
        </p>
      </Panel>

      <Panel title="時間とお金" flashKey={`${view.me.hours}/${view.me.weeklyHours}/${view.money}`}>
        <p className="mb-1">{CONTENT.scenario.work.hours_label[view.role]}</p>
        <HoursPips hours={view.me.hours} weekly={view.me.weeklyHours} role={view.role} />
        <p className="mt-1 text-xs text-muted">
          今週 残り {view.me.hours} / {view.me.weeklyHours} 時間（砂時計ひとつが1時間）
        </p>
        {view.money !== null && (
          <div className="mt-3">
            <p className="mb-1">この{seasonOf(CONTENT)}に使えるお金</p>
            <MoneyCoins money={view.money} coin={CONTENT.scenario.work.currency.coin} format={(n) => formatMoney(CONTENT, n)} />
            <p className="text-xs text-muted">硬貨ひとつが約{formatMoney(CONTENT, CONTENT.scenario.work.currency.coin)}</p>
          </div>
        )}
      </Panel>

      <Panel
        title={view.role === 'child' ? '自分の希望' : view.role === 'supporter' ? 'ケース：把握している希望' : '子どもについて把握している希望'}
        flashKey={view.aspirations.map((a) => `${a.id}:${a.status ?? ''}`).join()}
      >
        {view.aspirations.length === 0 ? (
          <div className="flex items-center gap-3">
            {view.role === 'child' && <HopePlant status={undefined} size={56} />}
            <p className="text-muted">{view.role === 'child' ? 'まだ、はっきりした希望はない。' : '把握している希望はない。'}</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {view.aspirations.map((a) => (
              <li key={a.id} className="flex items-center gap-3">
                {/* 植物で表すのは本人の希望だけ。他者には「受け取った言葉」として表す */}
                {a.status ? <HopePlant status={state.aspirations.find((x) => x.id === a.id)?.status} size={64} /> : <LetterIcon />}
                <div>
                  <p className="font-bold">{a.text}</p>
                  <p className="text-xs text-muted">
                    {a.how}
                    {a.status && `・${a.status}`}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
        {view.role !== 'child' && <p className="mt-2 text-xs text-muted">本人の気持ちそのものではなく、あなたが受け取った内容・解釈です。</p>}
      </Panel>

      {view.plan && (
        <Panel title="支援計画" flashKey={`${view.plan.status}/${view.plan.steps.filter((x) => x.done).length}/${view.plan.steps.length}`}>
          <p className="mb-1">
            <span className={`mr-1 inline-block h-2 w-2 rounded-full ${view.plan.status === '進行中' ? 'bg-emerald-500' : 'bg-stone-400'}`} aria-hidden="true" />
            {view.plan.status}・{view.plan.consent}
          </p>
          <ul className="space-y-1">
            {view.plan.steps.map((s, i) => (
              <li key={i} className="flex items-start gap-2">
                <span
                  className={`mt-1 inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-sm border text-[9px] ${s.done ? 'border-emerald-600 bg-emerald-500 text-white' : 'border-stone-400'}`}
                  aria-hidden="true"
                >
                  {s.done ? '✓' : ''}
                </span>
                <span>
                  {s.text}
                  {s.done && '（済）'}
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {view.knowledge.length > 0 && (
        <Panel title="知っていること" flashKey={String(view.knowledge.length)}>
          <ul className="space-y-1">
            {view.knowledge.map((k, i) => (
              <li key={i}>
                {k.text}
                <span className="ml-1 text-xs text-muted">（{k.source}）</span>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {view.resources.length > 0 && (
        <Panel title="知っている資源" flashKey={view.resources.map((r) => r.status).join()}>
          <ul className="space-y-1">
            {view.resources.map((r, i) => (
              <li key={i}>
                {r.name}
                <span className="ml-1 text-xs text-muted">（{r.status}）</span>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <PremisePanel state={state} />

      <Panel title="関係" flashKey={view.relations.map((r) => r.level).join()}>
        <ul className="space-y-1">
          {view.relations.map((r, i) => (
            <li key={i} className="flex items-center justify-between gap-2">
              <span>{r.name}</span>
              <span className="flex items-center gap-2 text-xs text-muted">
                <TrustDots level={r.level} color={ROLE_HEX[view.role]} />
                {r.text}
              </span>
            </li>
          ))}
        </ul>
      </Panel>

    </aside>
  );
}

/** この夏の前提（選んでいない条件）。いつでも見返せるように、たたんで置く。 */
function PremisePanel({ state }: { state: WorldState }) {
  const items = premiseFor(CONTENT, state, state.role);
  if (items.length === 0) return null;
  return (
    <details className="rounded-lg border border-line bg-white p-3">
      <summary className="cursor-pointer font-bold">この{seasonOf(CONTENT)}の前提（選んでいない条件）</summary>
      <ul className="mt-2 space-y-2">
        {items.map((p) => (
          <li key={p.id} className="flex items-start gap-2">
            <PremiseIcon kind={p.icon} color={ROLE_HEX[state.role]} size={26} />
            <span>{p.text}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}

/** 夏（シナリオ期間）のどこにいるかを、伸びる帯で見せる。 */
function SummerProgress({ day, role }: { day: number; role: WorldState['role'] }) {
  const end = CONTENT.scenario.end_day;
  const pct = Math.min(100, Math.round((day / end) * 100));
  return (
    <div className="mt-1.5 flex items-center gap-2" aria-label={`${seasonOf(CONTENT)}の${pct}%まで進んだ`}>
      <span aria-hidden="true">🌱</span>
      <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-paper">
        <div className="progress-fill h-full rounded-full" style={{ width: `${Math.max(2, pct)}%`, backgroundColor: ROLE_HEX[role] }} />
      </div>
      <span aria-hidden="true">🌻</span>
    </div>
  );
}

function Panel({ title, children, flashKey = '' }: { title: string; children: React.ReactNode; flashKey?: string }) {
  const n = useFlash(flashKey);
  return (
    // 中身を作り直さずに光らせ直すため、同じ動きの2つのクラスを交互に付ける
    <section className={`rounded-lg border border-line bg-white p-3 ${n === 0 ? '' : n % 2 ? 'flash' : 'flash-b'}`}>
      <h3 className="mb-2 font-bold">{title}</h3>
      {children}
    </section>
  );
}
