import Link from 'next/link';
import { HowToPlay } from '@/components/HowToPlay';
import { Reveal } from '@/components/Motion';
import { HeroScene } from '@/visual/Hero';

/** はじめる前に知っておいてほしいこと。絵記号＋短い見出し＋説明。 */
const NOTES = [
  { icon: 'mask', title: 'ぜんぶ架空', text: '人物・団体・制度はすべて架空です。確率などは統計ではなく「ゲーム上の仮定」です。' },
  { icon: 'compass', title: '予測ではない', text: '現実の人生や政策の効果を予測するものではありません。診断や相談の代わりにもなりません。' },
  { icon: 'pause', title: 'いつでも中断', text: '家計や、気持ちが伝わらない場面が出てきます。つらいときは、いつでもやめられます。' },
  { icon: 'shield', title: 'どこにも送らない', text: 'ログインは不要。選んだ内容はどこにも送信しません。保存するかどうかも選べます。' },
] as const;

export default function Home() {
  return (
    <div className="space-y-14">
      <section className="py-4 text-center">
        <HeroScene />
        <p className="rise mt-4 text-sm tracking-widest text-muted">3つの立場、1つの社会、無数の人生。</p>
        <h1 className="rise mt-3 font-serif text-4xl font-bold leading-snug text-balance sm:text-5xl" style={{ animationDelay: '0.15s' }}>
          すべての子どもに、選べる未来を。
        </h1>
        <p className="rise mx-auto mt-5 max-w-2xl text-muted" style={{ animationDelay: '0.3s' }}>
          子ども、親・養育者、支援者。同じ出来事を、立場を変えて生きてみるシミュレーションです。
          声を上げること、届くこと、考慮されること、希望が実現すること。それぞれが別のことだと、体験から考えます。
        </p>
        <div className="rise mt-8" style={{ animationDelay: '0.45s' }}>
          <Link
            href="/play/"
            className="pulse-ring inline-flex items-center gap-2 rounded-full bg-ink px-10 py-4 text-lg font-bold text-white transition hover:scale-105"
          >
            はじめる
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      <HowToPlay />

      <section aria-labelledby="notice">
        <h2 id="notice" className="text-center font-serif text-2xl font-bold">
          はじめる前に
        </h2>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2">
          {NOTES.map((n, i) => (
            <Reveal as="li" key={n.title} delay={i * 0.1} className="flex items-start gap-3 rounded-xl border border-line bg-white p-4">
              <NoteIcon kind={n.icon} />
              <div>
                <p className="font-bold">{n.title}</p>
                <p className="mt-0.5 text-sm text-muted">{n.text}</p>
              </div>
            </Reveal>
          ))}
        </ul>
        <Reveal className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-ink bg-white p-4" delay={0.2}>
          <p className="text-sm">ゲームの外で話したいこと、やってみたいことがあるときは、相談先のページをいつでも開けます。</p>
          <Link href="/help/" className="rounded-full border-2 border-ink px-4 py-1.5 text-sm font-bold hover:bg-paper">
            相談先のページ
          </Link>
        </Reveal>
      </section>
    </div>
  );
}

function NoteIcon({ kind }: { kind: (typeof NOTES)[number]['icon'] }) {
  return (
    <svg viewBox="0 0 40 40" className="h-11 w-11 shrink-0" aria-hidden="true">
      <circle cx="20" cy="20" r="19" fill="#f6efe3" />
      <g fill="none" stroke="#1f2430" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        {kind === 'mask' && (
          <>
            <path d="M9 14c4-2 18-2 22 0 0 9-5 15-11 15S9 23 9 14z" />
            <path d="M14 19h4M22 19h4M16 24c2.5 2 5.5 2 8 0" />
          </>
        )}
        {kind === 'compass' && (
          <>
            <circle cx="20" cy="20" r="10" />
            <path d="M24 16l-2.5 6.5L16 24l2.5-6.5z" fill="#d9734e" stroke="none" />
          </>
        )}
        {kind === 'pause' && (
          <>
            <circle cx="20" cy="20" r="10" />
            <path d="M17 15v10M23 15v10" />
          </>
        )}
        {kind === 'shield' && (
          <>
            <path d="M20 9l9 3v7c0 6-4 10-9 12-5-2-9-6-9-12v-7z" />
            <path d="M16 20l3 3 5-6" stroke="#2f8a83" />
          </>
        )}
      </g>
    </svg>
  );
}
