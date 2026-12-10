'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useSettings } from '@/stores/settings';

export function SiteHeader() {
  const { fontScale, reduceMotion, setFontScale, setReduceMotion, hydrate } = useSettings();
  const [open, setOpen] = useState(false);

  useEffect(() => hydrate(), [hydrate]);
  useEffect(() => {
    document.documentElement.style.fontSize = `${16 * fontScale}px`;
    document.documentElement.classList.toggle('reduce-motion', reduceMotion);
  }, [fontScale, reduceMotion]);

  return (
    <header className="border-b border-line bg-paper/95">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-3">
        <Link href="/" className="font-bold tracking-wide">
          YELL Voice <span className="text-xs font-normal text-muted">（仮称・試作版）</span>
        </Link>
        <nav aria-label="メインメニュー" className="flex flex-wrap items-center gap-1 text-sm">
          <Link className="rounded px-3 py-2 hover:bg-white" href="/play/">あそぶ</Link>
          <Link className="rounded px-3 py-2 hover:bg-white" href="/help/">権利と相談先</Link>
          <Link className="rounded px-3 py-2 hover:bg-white" href="/about/">この作品について</Link>
          <button
            type="button"
            className="rounded px-3 py-2 hover:bg-white"
            aria-expanded={open}
            aria-controls="settings-panel"
            onClick={() => setOpen((v) => !v)}
          >
            表示の設定
          </button>
        </nav>
      </div>
      {open && (
        <div id="settings-panel" className="border-t border-line bg-white">
          <div className="mx-auto flex max-w-5xl flex-wrap gap-6 px-4 py-3 text-sm">
            <fieldset className="flex items-center gap-2">
              <legend className="sr-only">文字の大きさ</legend>
              <span aria-hidden>文字の大きさ：</span>
              {([1, 1.15, 1.3] as const).map((v, i) => (
                <label key={v} className="flex items-center gap-1">
                  <input type="radio" name="font" checked={fontScale === v} onChange={() => setFontScale(v)} />
                  {['ふつう', '大きい', 'とても大きい'][i]}
                </label>
              ))}
            </fieldset>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={reduceMotion} onChange={(e) => setReduceMotion(e.target.checked)} />
              動きを減らす
            </label>
          </div>
        </div>
      )}
    </header>
  );
}
