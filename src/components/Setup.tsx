'use client';
import { useEffect, useId, useRef, useState } from 'react';
import type { Role } from '@/schemas/content';
import { CONTENT } from '@/content';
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
import { downloadText } from './download';

/** 視点選びの絵。養育者の見た目は世界のたねで決まるので、ここでは特定しない絵にする。 */
const ROLE_LOOK = { child: 'child', caregiver: 'guardian', supporter: 'supporter' } as const;

const ROLE_INTRO: Record<Role, { who: string; desc: string; border: string }> = {
  child: { who: 'ハル（中学2年）', desc: '絵を描くのが好き。ある日、夏の美術講座のポスターを見つける。', border: 'border-child' },
  caregiver: { who: 'ハルの養育者', desc: '仕事をしながら家計をやりくりしている。ハルと話せる時間は多くない。', border: 'border-caregiver' },
  supporter: { who: 'サエキさん（地域の学習スペースのスタッフ）', desc: '何人もの子に関わる。使える時間と権限には限りがある。', border: 'border-supporter' },
};

export function Setup() {
  const start = useGame((s) => s.start);
  const load = useGame((s) => s.load);
  const startError = useGame((s) => s.startError);
  const [role, setRole] = useState<Role>('child');
  const [seed, setSeed] = useState('');
  const [saveMode, setSaveMode] = useState<'none' | 'local'>('none');
  const [saves, setSaves] = useState<SaveRecord[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const seedId = useId();

  useEffect(() => {
    setSeed(randomSeed());
    setSaves(listSaves());
  }, []);

  const seedValid = /^[a-zA-Z0-9_-]{1,32}$/.test(seed);

  function onLoad(r: SaveRecord) {
    const res = restore(CONTENT, r);
    if (!res.ok) return setMessage(res.error);
    load(res.state, r.id, res.versionMismatch ? 'このセーブは以前の版で作られました。内容が少し変わっている可能性があります。' : undefined);
  }

  async function onImport(file: File) {
    const res = parseImport(CONTENT, await file.text());
    if (!res.ok) return setMessage(res.error);
    // 手元のセーブを上書きしないよう、新しい ID で保存する。
    const saved = importAsNew(res.record);
    if (!saved) return setMessage('このブラウザに保存できませんでした（容量不足や、保存が許可されていない端末の可能性があります）。');
    setSaves(listSaves());
    setMessage(`「${saved.name}」を読み込みました。一覧の「つづきから」で再開できます。`);
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">{CONTENT.scenario.title}</h1>
        <p className="mt-2 text-muted">{CONTENT.scenario.summary}</p>
      </div>

      <form
        className="space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (seedValid) start(seed, role, saveMode);
        }}
      >
        <fieldset>
          <legend className="font-bold">だれの視点で生きる？</legend>
          <p className="text-sm text-muted">3つの視点は、同じ世界・同じ出来事を共有しています。</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {(['child', 'caregiver', 'supporter'] as const).map((r) => (
              <label
                key={r}
                className={`cursor-pointer rounded-lg border-2 border-l-8 ${ROLE_INTRO[r].border} bg-white p-4 ${
                  role === r ? 'ring-2 ring-ink' : 'border-line'
                }`}
              >
                <span className="flex gap-3">
                  <Portrait look={ROLE_LOOK[r]} />
                  <span>
                    <input type="radio" name="role" value={r} checked={role === r} onChange={() => setRole(r)} className="mr-2" />
                    <span className="font-bold">{ROLE_LABEL[r]}</span>
                    {role === r && <span className="ml-2 text-xs">（選択中）</span>}
                    <span className="mt-1 block text-sm">{ROLE_INTRO[r].who}</span>
                    <span className="mt-1 block text-sm text-muted">{ROLE_INTRO[r].desc}</span>
                  </span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor={seedId} className="font-bold">
            世界のたね（シード）
          </label>
          <p className="text-sm text-muted">
            同じたね・同じ選択なら、同じ結果になります。たねは架空の世界の初期条件だけを表し、あなたの情報は含みません。
          </p>
          <div className="mt-2 flex gap-2">
            <input
              id={seedId}
              value={seed}
              onChange={(e) => setSeed(e.target.value.trim())}
              className="w-48 rounded border border-line bg-white px-3 py-2 font-mono"
              aria-invalid={!seedValid}
              aria-describedby={`${seedId}-hint`}
              maxLength={32}
            />
            <button type="button" className="rounded border border-line bg-white px-3 py-2 text-sm" onClick={() => setSeed(randomSeed())}>
              ランダム
            </button>
          </div>
          <p id={`${seedId}-hint`} className="mt-1 text-xs text-muted">
            半角英数字・-・_ で32文字まで
          </p>
        </div>

        <fieldset>
          <legend className="font-bold">保存する？</legend>
          <div className="mt-2 space-y-1 text-sm">
            <label className="flex items-start gap-2">
              <input type="radio" name="save" checked={saveMode === 'none'} onChange={() => setSaveMode('none')} className="mt-1.5" />
              <span>保存しないで遊ぶ（学校などの共有端末におすすめ。ページを閉じると消えます）</span>
            </label>
            <label className="flex items-start gap-2">
              <input type="radio" name="save" checked={saveMode === 'local'} onChange={() => setSaveMode('local')} className="mt-1.5" />
              <span>このブラウザに自動で保存する（同じ端末を使う人には見える可能性があります。いつでも削除できます）</span>
            </label>
          </div>
        </fieldset>

        <button type="submit" disabled={!seedValid} className="rounded-full bg-ink px-8 py-3 font-bold text-white disabled:opacity-40">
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
