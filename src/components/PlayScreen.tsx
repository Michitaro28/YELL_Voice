'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { CONTENT } from '@/content';
import { projectFor, ROLE_LABEL, type RoleView } from '@/engine/projection';
import { dayToDate } from '@/engine/text';
import { exportJson, newSaveId, toSaveRecord } from '@/persistence/saves';
import { useGame } from '@/stores/game';
import { downloadText } from './download';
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
  const [ackSensitive, setAckSensitive] = useState<string | null>(null);

  const view = projectFor(CONTENT, state, state.role);
  const aw = state.awaiting;
  const ev = aw ? CONTENT.events[aw.event] : undefined;
  const sensitive = ev && (ev.sensitivity === 'moderate' || ev.sensitivity === 'severe') && ackSensitive !== aw?.event;
  // とばす選択肢は、いま実際に選べるときだけ出す（選べないボタンで先へ進めなくならないように）。
  const canSkip = !!ev?.skip_choice && !!aw?.choices.some((c) => c.id === ev.skip_choice && c.available);

  // 新しい場面が来たら見出しにフォーカスを移す（スクリーンリーダー・キーボード操作向け）
  useEffect(() => {
    headingRef.current?.focus();
  }, [aw?.event, aw?.day]);

  // 直前の場面以降に起きたこと（自分の視点で見えたもの）
  const recent = view.log.slice(-4);
  const older = view.log.slice(0, -4);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <div className="space-y-5">
        <div className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border-l-8 ${ROLE_BORDER[state.role]} bg-white px-4 py-2`}>
          <p className="text-sm">
            <span className="font-bold">{ROLE_LABEL[state.role]}の視点</span>（{view.me.name}）・{view.date}
          </p>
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

        {older.length > 0 && (
          <details className="rounded-lg border border-line bg-white p-3 text-sm">
            <summary className="cursor-pointer">これまでのこと（{older.length}件）</summary>
            <ol className="mt-3 space-y-4">
              {older.map((e) => (
                <li key={e.seq}>
                  <p className="text-xs text-muted">{e.date}</p>
                  <Story text={e.text} />
                </li>
              ))}
            </ol>
          </details>
        )}

        <ol className="space-y-4" aria-label="最近の出来事">
          {recent.map((e) => (
            <li key={e.seq} className="fade-up rounded-lg bg-white/60 p-4">
              <p className="text-xs text-muted">{e.date}</p>
              <Story text={e.text} />
            </li>
          ))}
        </ol>

        {aw && ev && (
          <section aria-labelledby="scene-h" className="fade-up rounded-lg border-2 border-ink bg-white p-5" key={`${aw.event}-${aw.day}`}>
            <p className="text-xs text-muted">{dayToDate(CONTENT, aw.day)}</p>
            <h2 id="scene-h" ref={headingRef} tabIndex={-1} className="text-lg font-bold">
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
                <div className="mt-3">
                  <Story text={aw.text} />
                </div>
                <ul className="mt-5 space-y-2">
                  {aw.choices.map((c) => (
                    <li key={c.id}>
                      <button
                        className="w-full rounded-lg border-2 border-ink px-4 py-3 text-left font-bold hover:bg-paper disabled:border-line disabled:font-normal disabled:text-muted"
                        disabled={!c.available}
                        aria-describedby={c.reason ? `why-${c.id}` : undefined}
                        onClick={() => pick(c.id)}
                      >
                        {c.label}
                      </button>
                      {c.reason && (
                        <p id={`why-${c.id}`} className="mt-1 pl-2 text-sm text-muted">
                          選べない理由：{c.reason}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        )}
      </div>

      <Dashboard view={view} />
    </div>
  );
}

function Dashboard({ view }: { view: RoleView }) {
  return (
    <aside aria-label="あなたの状況" className="space-y-4 text-sm">
      <Panel title="時間とお金">
        <dl className="grid grid-cols-[auto_1fr] gap-x-3">
          <dt>{view.role === 'child' ? '自由な時間' : view.role === 'caregiver' ? 'ハルと話せる時間' : 'ハルに使える時間'}</dt>
          <dd>
            今週 残り {view.me.hours} / {view.me.weeklyHours} 時間
          </dd>
          {view.money !== null && (
            <>
              <dt>この夏に使えるお金</dt>
              <dd>{view.money.toLocaleString('ja-JP')} 円</dd>
            </>
          )}
        </dl>
      </Panel>

      <Panel title={view.role === 'child' ? '自分の希望' : view.role === 'supporter' ? 'ケース：把握している希望' : '子どもについて把握している希望'}>
        {view.aspirations.length === 0 ? (
          <p className="text-muted">{view.role === 'child' ? 'まだ、はっきりした希望はない。' : '把握している希望はない。'}</p>
        ) : (
          <ul className="space-y-2">
            {view.aspirations.map((a) => (
              <li key={a.id}>
                <p>{a.text}</p>
                <p className="text-xs text-muted">
                  {a.how}
                  {a.status && `・${a.status}`}
                </p>
              </li>
            ))}
          </ul>
        )}
        {view.role !== 'child' && <p className="mt-2 text-xs text-muted">本人の気持ちそのものではなく、あなたが受け取った内容・解釈です。</p>}
      </Panel>

      {view.plan && (
        <Panel title="支援計画">
          <p>
            {view.plan.status}・{view.plan.consent}
          </p>
          <ul className="mt-1 list-disc pl-5">
            {view.plan.steps.map((s, i) => (
              <li key={i}>
                {s.text}
                {s.done && '（済）'}
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {view.knowledge.length > 0 && (
        <Panel title="知っていること">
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
        <Panel title="知っている資源">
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

      <Panel title="関係">
        <ul className="space-y-1">
          {view.relations.map((r, i) => (
            <li key={i}>
              {r.name}：{r.text}
            </li>
          ))}
        </ul>
      </Panel>

      <Link href="/help/" className="block rounded-lg border border-line bg-white p-3 text-center underline">
        ゲームの外で話したいときは（相談先）
      </Link>
    </aside>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-line bg-white p-3">
      <h3 className="mb-2 font-bold">{title}</h3>
      {children}
    </section>
  );
}
