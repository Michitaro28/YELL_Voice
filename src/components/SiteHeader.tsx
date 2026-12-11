'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useSettings } from '@/stores/settings';

export function SiteHeader() {
  const { fontScale, reduceMotion, setFontScale, setReduceMotion, hydrate } = useSettings();
  const [open, setOpen] = useState(false);
  const path = usePathname() ?? '/';
  const here = (href: string) => (path === href || path === href.replace(/\/$/, '') ? 'page' : undefined);

  useEffect(() => hydrate(), [hydrate]);
  useEffect(() => {
    document.documentElement.style.fontSize = `${16 * fontScale}px`;
    document.documentElement.classList.toggle('reduce-motion', reduceMotion);
  }, [fontScale, reduceMotion]);

  return (
    <header className="border-b border-line bg-paper/95">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-3">
        <Link href="/" className="group flex items-center gap-2 font-bold tracking-wide" aria-current={here('/')}>
          <Logo />
          <span>
            YELL Voice <span className="text-xs font-normal text-muted">（仮称・試作版）</span>
          </span>
        </Link>
        <nav aria-label="メインメニュー" className="flex flex-wrap items-center gap-1 text-sm">
          <Link className="nav-link rounded px-3 py-2 hover:bg-white" href="/play/" aria-current={here('/play/')}>あそぶ</Link>
          <Link className="nav-link rounded px-3 py-2 hover:bg-white" href="/help/" aria-current={here('/help/')}>権利と相談先</Link>
          <Link className="nav-link rounded px-3 py-2 hover:bg-white" href="/about/" aria-current={here('/about/')}>この作品について</Link>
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
        <div id="settings-panel" className="fade-up border-t border-line bg-white">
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

/** ロゴ：3つの点（3つの立場）から吹き出しが生まれる。 */
function Logo() {
  return (
    <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden="true">
      <path d="M5 6h22a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3H14l-6 5v-5H5a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3z" fill="#fff" stroke="#1f2430" strokeWidth="2" className="transition-transform duration-300 group-hover:-rotate-6" style={{ transformOrigin: '16px 16px', transformBox: 'view-box' }} />
      <circle cx="10" cy="14.5" r="2.2" fill="#d9734e" className="dot-bounce" />
      <circle cx="16" cy="14.5" r="2.2" fill="#2f8a83" className="dot-bounce" style={{ animationDelay: '.15s' }} />
      <circle cx="22" cy="14.5" r="2.2" fill="#4a5bb0" className="dot-bounce" style={{ animationDelay: '.3s' }} />
    </svg>
  );
}
