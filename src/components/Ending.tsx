'use client';
import Link from 'next/link';
import { useState } from 'react';
import type { Role } from '@/schemas/content';
import { CONTENT } from '@/content';
import { buildEpilogue, buildReflection } from '@/engine/endings';
import { projectFor, ROLE_LABEL } from '@/engine/projection';
import type { Summary } from '@/engine/summary';
import { exportJson, newSaveId, toSaveRecord } from '@/persistence/saves';
import { currentDigest, useGame, type TimelineDigest } from '@/stores/game';
import { downloadText } from './download';
import { Story } from './Story';

type Tab = 'epilogue' | 'other' | 'reflection' | 'whatif';

export function Ending() {
  const state = useGame((s) => s.state)!;
  const previous = useGame((s) => s.previous);
  const whatIf = useGame((s) => s.whatIf);
  const quit = useGame((s) => s.quit);
  const notice = useGame((s) => s.notice);
  const clearNotice = useGame((s) => s.clearNotice);
  const [tab, setTab] = useState<Tab>('epilogue');
  const [otherRole, setOtherRole] = useState<Role>(state.role === 'child' ? 'caregiver' : 'child');

  const epi = buildEpilogue(CONTENT, state, state.role);
  const ref = buildReflection(CONTENT, state);

  const tabs: [Tab, string][] = [
    ['epilogue', 'エピローグ'],
    ['other', '別の視点で見る'],
    ['reflection', '振り返り'],
    ['whatif', 'もしも'],
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">この夏の終わりに</h1>
      {notice && (
        <p role="status" className="flex justify-between rounded bg-amber-50 p-3 text-sm">
          {notice}
          <button onClick={clearNotice} className="underline">
            閉じる
          </button>
        </p>
      )}

      <div role="tablist" aria-label="エンディングの表示" className="flex flex-wrap gap-1 border-b border-line">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            role="tab"
            id={`tab-${id}`}
            aria-selected={tab === id}
            aria-controls={`panel-${id}`}
            className={`rounded-t px-4 py-2 text-sm ${tab === id ? 'border border-b-0 border-line bg-white font-bold' : ''}`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === 'epilogue' && (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-line bg-white p-4">
                <h2 className="text-sm font-bold text-muted">声のゆくえ（過程）</h2>
                <p className="mt-1">{epi.voiceLine}</p>
              </div>
              <div className="rounded-lg border border-line bg-white p-4">
                <h2 className="text-sm font-bold text-muted">希望のゆくえ（結果）</h2>
                <p className="mt-1">{epi.realizationLine}</p>
              </div>
            </div>
            <p className="text-xs text-muted">
              意見が尊重されたかどうかと、希望が実現したかどうかは、別々に記録しています。どちらも点数ではありません。
            </p>
            <ul className="space-y-4">
              {epi.themes.map((t) => (
                <li key={t.id} className="rounded-lg bg-white p-5">
                  <h3 className="text-lg font-bold">{t.title}</h3>
                  <p className="mt-2">{t.text}</p>
                  <p className="mt-3 border-t border-line pt-2 text-sm text-muted">{t.reflection}</p>
                </li>
              ))}
            </ul>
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
              <h2 className="font-bold">転機</h2>
              <ol className="mt-2 space-y-2 text-sm">
                {ref.turningPoints.map((t, i) => (
                  <li key={i} className="rounded bg-white p-3">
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
                  <div key={w.person} className="rounded bg-white p-3 text-sm">
                    <h3 className="font-bold">{w.person}</h3>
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

      <section className="rounded-lg border-2 border-ink bg-white p-5">
        <p className="font-bold">ゲームの外にも、あなたの人生がある。</p>
        <p className="mt-1">話したいこと、やってみたいこと、変えてほしいことがあるとき、相談できる場所があります。</p>
        <Link href="/help/" className="mt-3 inline-block underline">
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
  return (
    <div className="space-y-4">
      <ol className="space-y-3">
        {v.log.map((e) => (
          <li key={e.seq} className="rounded bg-white p-4">
            <p className="text-xs text-muted">{e.date}</p>
            <Story text={e.text.replace(/^▶ /m, '')} />
          </li>
        ))}
      </ol>
      <div className="rounded-lg border border-line bg-white p-4">
        <h3 className="font-bold">{ROLE_LABEL[role]}から見たこの夏</h3>
        <ul className="mt-2 space-y-2">
          {epi.themes.map((t) => (
            <li key={t.id}>
              <span className="font-bold">{t.title}：</span>
              {t.text}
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
  ['realized', '講座に参加した'],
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
            <td className="p-2">{a.summary[k] ? 'はい' : 'いいえ'}</td>
            <td className="p-2">{b.summary[k] ? 'はい' : 'いいえ'}</td>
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
