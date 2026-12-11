'use client';
import { useEffect, useId, useRef, useState } from 'react';
import type { Role } from '@/schemas/content';
import { contentFor, WORKS } from '@/content';
import { randomSeed } from '@/engine/rng';
import { ROLE_LABEL } from '@/engine/projection';
import {
  deleteAllSaves,
  deleteSave,
  exportJson,
  listSaves,
  parseImport,
  importAsNew,
  restore,
  type SaveRecord,
} from '@/persistence/saves';
import { useGame } from '@/stores/game';
import { Portrait } from '@/visual/Hero';
import { ROLE_HEX } from '@/visual/entries';
import { downloadText } from './download';

/** 視点選びの絵。養育者の見た目は世界のたねで決まるので、ここでは特定しない絵にする。 */
const ROLE_LOOK = { child: 'child', caregiver: 'guardian', supporter: 'supporter' } as const;

/** 作品はたねで決まるので、ここでは特定の人物ではなく「立場」として紹介する。 */
const ROLE_INTRO: Record<Role, { who: string; desc: string; border: string; tint: string }> = {
  child: { who: 'やってみたいことがある', desc: 'だれに、いつ、どんな形で話すかを選ぶ。気持ちが決まるまで待ってもいい。', border: 'border-child', tint: 'bg-[#fdf1ea]' },
  caregiver: { who: 'その子と暮らす大人', desc: '暮らしをやりくりしながら、子どもの希望に耳を傾け、できることや難しい理由を伝える。', border: 'border-caregiver', tint: 'bg-[#eaf5f3]' },
  supporter: { who: '地域でその子に関わる人', desc: '本人の言葉を聞き、だれに何を伝えてよいかを確かめ、一緒に方法を探す。', border: 'border-supporter', tint: 'bg-[#eef0fa]' },
};

export function Setup() {
  const start = useGame((s) => s.start);
  const load = useGame((s) => s.load);
  const startError = useGame((s) => s.startError);
  const [role, setRole] = useState<Role | 'random'>('random');
  const [work, setWork] = useState<string>('random');
  const [seed, setSeed] = useState('');
  const [saveMode, setSaveMode] = useState<'none' | 'local'>('none');
  const [saves, setSaves] = useState<SaveRecord[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [rolls, setRolls] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);
  const seedId = useId();

  useEffect(() => {
    setSeed(randomSeed());
    setSaves(listSaves());
  }, []);

  const seedValid = /^[a-zA-Z0-9_-]{1,32}$/.test(seed);

  function onLoad(r: SaveRecord) {
    const res = restore(contentFor, r);
    if (!res.ok) return setMessage(res.error);
    load(res.state, r.id, res.versionMismatch ? 'このセーブは以前の版で作られました。内容が少し変わっている可能性があります。' : undefined);
  }

  async function onImport(file: File) {
    const res = parseImport(contentFor, await file.text());
    if (!res.ok) return setMessage(res.error);
    // 手元のセーブを上書きしないよう、新しい ID で保存する。
    const saved = importAsNew(res.record);
    if (!saved) return setMessage('このブラウザに保存できませんでした（容量不足や、保存が許可されていない端末の可能性があります）。');
    setSaves(listSaves());
    setMessage(`「${saved.name}」を読み込みました。一覧の「つづきから」で再開できます。`);
  }

  return (
    <div className="space-y-8">
      <div className="rise">
        <p className="text-xs tracking-widest text-muted">{WORKS.length}つの作品・{new Set(WORKS.map((w) => w.scenario.country)).size}つの国</p>
        <h1 className="font-serif text-3xl font-bold">どこで、だれとして生きる？</h1>
        <p className="mt-2 text-muted">国も、物語も、家庭の事情も、世界のたねで決まります。あなたが選べるのは、その先のことです。</p>
      </div>

      <form
        className="space-y-8"
        onSubmit={(e) => {
          e.preventDefault();
          if (seedValid) start(seed, role, saveMode, work);
        }}
      >
        <WorkPicker work={work} setWork={setWork} />

        <fieldset>
          <legend className="flex items-center gap-2 font-bold">
            <StepNo n={2} />
            だれの視点で生きる？
          </legend>
          <p className="mt-1 text-sm text-muted">3つの視点は、同じ世界・同じ出来事を共有しています。どの作品でも、この3つの立場があります。</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {(['random', 'child', 'caregiver', 'supporter'] as const).map((r, i) => {
              const on = role === r;
              const intro = r === 'random' ? null : ROLE_INTRO[r];
              return (
                <div key={r} className="para-in" style={{ animationDelay: `${i * 0.1}s` }}>
                  <label
                    className={`lift relative block h-full cursor-pointer rounded-xl border-2 border-l-8 p-4 focus-within:ring-2 focus-within:ring-ink ${
                      on ? `lift-on ring-2 ring-ink ${intro?.tint ?? 'bg-[#f6efe3]'}` : 'border-line bg-white hover:bg-paper'
                    }`}
                    style={{ borderLeftColor: r === 'random' ? '#1f2430' : ROLE_HEX[r] }}
                  >
                    {on && (
                      <span className="stamp absolute right-2 top-2 rounded-full bg-ink px-2 py-0.5 text-xs font-bold text-white">
                        ✓ えらんだ
                      </span>
                    )}
                    <span className="flex flex-col items-center gap-2 text-center">
                      <span key={on ? 'on' : 'off'} className={`flex h-28 items-end ${on ? 'hop' : ''}`}>
                        {r === 'random' ? (
                          <span className="flex items-end gap-0.5">
                            <Portrait look="guardian" className="h-20 w-10 opacity-80" />
                            <Portrait look="child" className="h-24 w-12" />
                            <Portrait look="supporter" className="h-20 w-10 opacity-80" />
                          </span>
                        ) : (
                          <Portrait look={ROLE_LOOK[r]} className="h-28 w-16" />
                        )}
                      </span>
                      <span>
                        <input type="radio" name="role" aria-label={r === 'random' ? 'おまかせ' : ROLE_LABEL[r]} aria-describedby={'role-desc-' + r} value={r} checked={on} onChange={() => setRole(r)} className="mr-2 accent-[#1f2430]" />
                        <span className="text-lg font-bold">{r === 'random' ? 'おまかせ' : ROLE_LABEL[r]}</span>
                      </span>
                      <span className="block text-sm">{intro?.who ?? 'だれになるかは、たねが決める'}</span>
                      <span id={'role-desc-' + r} className="block text-sm text-muted">{intro?.desc ?? '自分では選ばずに、生まれてみる。'}</span>
                    </span>
                  </label>
                </div>
              );
            })}
          </div>
        </fieldset>

        <div>
          <label htmlFor={seedId} className="flex items-center gap-2 font-bold">
            <StepNo n={3} />
            世界のたね（シード）
          </label>
          <p className="mt-1 text-sm text-muted">
            同じたね・同じ選択なら、同じ結果になります。たねは架空の世界の初期条件（家計や勤務など）だけを決め、あなたの情報は含みません。
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <input
              id={seedId}
              value={seed}
              onChange={(e) => setSeed(e.target.value.trim())}
              className="w-48 rounded-lg border-2 border-line bg-white px-3 py-2 font-mono focus:border-ink focus:outline-none"
              aria-invalid={!seedValid}
              aria-describedby={`${seedId}-hint`}
              maxLength={32}
            />
            <button
              type="button"
              className="flex items-center gap-2 rounded-lg border-2 border-line bg-white px-3 py-2 text-sm hover:border-ink"
              onClick={() => {
                setSeed(randomSeed());
                setRolls((n) => n + 1);
              }}
            >
              <DiceIcon key={rolls} spin={rolls > 0} />
              ランダム
            </button>
          </div>
          <p id={`${seedId}-hint`} className={`mt-1 text-xs ${seedValid ? 'text-muted' : 'font-bold text-red-700'}`}>
            半角英数字・-・_ で32文字まで
          </p>
        </div>

        <fieldset>
          <legend className="flex items-center gap-2 font-bold">
            <StepNo n={4} />
            保存する？
          </legend>
          <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
            {(
              [
                ['none', '保存しないで遊ぶ', '学校などの共有端末におすすめ。ページを閉じると消えます。', 'leaf'],
                ['local', 'このブラウザに自動で保存する', '同じ端末を使う人には見える可能性があります。いつでも削除できます。', 'box'],
              ] as const
            ).map(([mode, title, desc, icon]) => (
              <label
                key={mode}
                className={`lift flex cursor-pointer items-start gap-3 rounded-xl border-2 p-3 focus-within:ring-2 focus-within:ring-ink ${
                  saveMode === mode ? 'lift-on border-ink bg-white' : 'border-line bg-white/60 hover:bg-white'
                }`}
              >
                <input type="radio" name="save" checked={saveMode === mode} onChange={() => setSaveMode(mode)} className="mt-1.5 accent-[#1f2430]" />
                <SaveIcon kind={icon} />
                <span>
                  <span className="block font-bold">{title}</span>
                  <span className="block text-muted">{desc}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <button
          type="submit"
          disabled={!seedValid}
          className="pulse-ring rounded-full bg-ink px-10 py-4 text-lg font-bold text-white transition hover:scale-105 disabled:animate-none disabled:opacity-40"
        >
          この視点ではじめる
        </button>
      </form>
      {startError && (
        <p role="alert" className="rounded bg-amber-50 p-3 text-sm">
          {startError}
        </p>
      )}

      <section aria-labelledby="saves-h" className="rounded-lg border border-line bg-white p-4">
        <h2 id="saves-h" className="font-bold">保存したデータ</h2>
        {message && (
          <p role="status" className="mt-2 rounded bg-paper p-2 text-sm">
            {message}
          </p>
        )}
        {saves.length === 0 ? (
          <p className="mt-2 text-sm text-muted">このブラウザに保存されたデータはありません。</p>
        ) : (
          <ul className="mt-2 divide-y divide-line">
            {saves.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <span>
                  {r.name}
                  <span className="ml-2 text-xs text-muted">{new Date(r.updatedAt).toLocaleString('ja-JP')}</span>
                </span>
                <span className="flex gap-2">
                  <button className="rounded border border-line px-2 py-1" onClick={() => onLoad(r)}>
                    つづきから
                  </button>
                  <button className="rounded border border-line px-2 py-1" onClick={() => downloadText(`yell-voice-${r.id}.json`, exportJson(r))}>
                    書き出す
                  </button>
                  <button
                    className="rounded border border-line px-2 py-1"
                    onClick={() => {
                      if (!deleteSave(r.id)) setMessage('削除できませんでした。');
                      setSaves(listSaves());
                    }}
                  >
                    削除
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          <button className="rounded border border-line px-3 py-1" onClick={() => fileRef.current?.click()}>
            ファイルから読み込む（JSON）
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void onImport(f);
              e.target.value = '';
            }}
          />
          {saves.length > 0 && (
            <button
              className="rounded border border-line px-3 py-1"
              onClick={() => {
                if (window.confirm('このブラウザに保存したデータをすべて削除しますか？')) {
                  if (!deleteAllSaves()) setMessage('削除できませんでした。');
                  setSaves(listSaves());
                }
              }}
            >
              すべて削除
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

function StepNo({ n }: { n: number }) {
  return (
    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-sm font-bold text-white" aria-hidden="true">
      {n}
    </span>
  );
}

function DiceIcon({ spin }: { spin: boolean }) {
  return (
    <svg viewBox="0 0 20 20" className={`h-5 w-5 ${spin ? 'dice' : ''}`} aria-hidden="true">
      <rect x="2" y="2" width="16" height="16" rx="4" fill="#fff" stroke="#1f2430" strokeWidth="1.6" />
      <circle cx="6.5" cy="6.5" r="1.4" fill="#d9734e" />
      <circle cx="10" cy="10" r="1.4" fill="#2f8a83" />
      <circle cx="13.5" cy="13.5" r="1.4" fill="#4a5bb0" />
    </svg>
  );
}

function SaveIcon({ kind }: { kind: 'leaf' | 'box' }) {
  return (
    <svg viewBox="0 0 32 32" className="h-9 w-9 shrink-0" aria-hidden="true">
      <circle cx="16" cy="16" r="15" fill="#f6efe3" />
      <g fill="none" stroke="#1f2430" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {kind === 'leaf' ? (
          <>
            <path d="M9 22c0-8 6-13 14-13 0 8-5 14-13 14" />
            <path d="M9 23l7-7" />
          </>
        ) : (
          <>
            <path d="M8 12l8-4 8 4v9l-8 4-8-4z" />
            <path d="M8 12l8 4 8-4M16 16v9" />
          </>
        )}
      </g>
    </svg>
  );
}

/** 作品と国：既定は「おまかせ」（たねで抽選）。授業などで同じ作品を遊ぶときは選べる。 */
function WorkPicker({ work, setWork }: { work: string; setWork: (w: string) => void }) {
  const selectId = useId();
  return (
    <fieldset>
      <legend className="flex items-center gap-2 font-bold">
        <StepNo n={1} />
        どの国の、どんな物語？
      </legend>
      <p className="mt-1 text-sm text-muted">
        『おまかせ』では、たねで作品が決まります（どの作品も同じ割合。人口の割合ではなく、ゲーム上の仮定です）。
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label
          className={`lift flex cursor-pointer items-center gap-3 rounded-xl border-2 p-3 focus-within:ring-2 focus-within:ring-ink ${
            work === 'random' ? 'lift-on border-ink bg-white' : 'border-line bg-white/60 hover:bg-white'
          }`}
        >
          <input type="radio" name="work" checked={work === 'random'} onChange={() => setWork('random')} className="accent-[#1f2430]" />
          <GlobeDice />
          <span>
            <span className="block font-bold">おまかせ（たねで決まる）</span>
            <span className="block text-sm text-muted">
              {[...new Set(WORKS.map((w) => w.scenario.work.country_name))].join('・')}のどこか
            </span>
          </span>
        </label>
        <div
          className={`lift flex items-center gap-3 rounded-xl border-2 p-3 focus-within:ring-2 focus-within:ring-ink ${
            work !== 'random' ? 'lift-on border-ink bg-white' : 'border-line bg-white/60'
          }`}
        >
          <input
            type="radio"
            name="work"
            aria-label="作品をえらぶ"
            checked={work !== 'random'}
            onChange={() => setWork(WORKS[0]!.scenario.id)}
            className="accent-[#1f2430]"
          />
          <span className="min-w-0 flex-1">
            <label htmlFor={selectId} className="block font-bold">
              作品をえらぶ
            </label>
            <select
              id={selectId}
              value={work === 'random' ? '' : work}
              onChange={(e) => setWork(e.target.value || 'random')}
              className="mt-1 w-full rounded-lg border-2 border-line bg-white px-2 py-1.5 text-sm"
            >
              <option value="">（えらばない）</option>
              {WORKS.map((w) => (
                <option key={w.scenario.id} value={w.scenario.id}>
                  {w.scenario.work.country_name}：{w.scenario.title}
                </option>
              ))}
            </select>
          </span>
        </div>
      </div>
      {work !== 'random' && contentFor(work) && (
        <p className="fade-up mt-2 rounded-lg bg-white p-3 text-sm">{contentFor(work)!.scenario.summary}</p>
      )}
    </fieldset>
  );
}

function GlobeDice() {
  return (
    <svg viewBox="0 0 40 40" className="h-11 w-11 shrink-0" aria-hidden="true">
      <circle cx="20" cy="20" r="17" fill="#e3ecf5" stroke="#36597d" strokeWidth="2" />
      <path d="M3 20h34M20 3c6 6 6 28 0 34M20 3c-6 6-6 28 0 34" fill="none" stroke="#36597d" strokeOpacity=".5" strokeWidth="1.5" />
      <g className="floaty">
        <rect x="24" y="22" width="14" height="14" rx="3" fill="#fff" stroke="#1f2430" strokeWidth="1.6" />
        <circle cx="28" cy="26" r="1.3" fill="#d9734e" />
        <circle cx="31" cy="29" r="1.3" fill="#2f8a83" />
        <circle cx="34" cy="32" r="1.3" fill="#4a5bb0" />
      </g>
    </svg>
  );
}
