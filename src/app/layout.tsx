import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { SiteHeader } from '@/components/SiteHeader';
import './globals.css';

export const metadata: Metadata = {
  title: 'YELL Voice（仮称）— すべての子どもに、選べる未来を。',
  description: '子ども・親・支援者の3つの立場から、声が届く／届かない過程を体験する人生シミュレーション（試作版）。',
  robots: { index: false },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body className="min-h-screen">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:bg-white focus:p-2">
          本文へ移動
        </a>
        <SiteHeader />
        <main id="main" className="mx-auto max-w-5xl px-4 py-6">
          {children}
        </main>
        <footer className="mt-12 border-t border-line py-6 text-center text-xs text-muted">
          <p>試作版（専門家による監修・子どもの試遊の前）。登場する人物・団体・制度はすべて架空です。</p>
          <p className="mt-1">
            ゲームの外で話したいことがあるときは <Link className="underline" href="/help/">相談先のページ</Link> へ。
          </p>
        </footer>
      </body>
    </html>
  );
}
