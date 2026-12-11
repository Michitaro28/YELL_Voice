import Link from 'next/link';
import { HeroScene } from '@/visual/Hero';

export default function Home() {
  return (
    <div className="space-y-10">
      <section className="py-4 text-center">
        <HeroScene />
        <p className="rise mt-4 text-sm tracking-widest text-muted">3つの立場、1つの社会、無数の人生。</p>
        <h1 className="rise mt-3 font-serif text-4xl font-bold leading-snug text-balance sm:text-5xl" style={{ animationDelay: '0.15s' }}>
          すべての子どもに、選べる未来を。
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-muted">
          子ども、親・養育者、支援者。同じ出来事を、立場を変えて生きてみるシミュレーションです。
          声を上げること、届くこと、考慮されること、希望が実現すること。それぞれが別のことだと、体験から考えます。
        </p>
        <Link
          href="/play/"
          className="mt-8 inline-block rounded-full bg-ink px-8 py-3 font-bold text-white hover:opacity-90"
        >
          はじめる
        </Link>
      </section>

      <section aria-labelledby="notice" className="rounded-lg border border-line bg-white p-5">
        <h2 id="notice" className="font-bold">はじめる前に</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
          <li>このゲームは試作版です。人物・団体・制度はすべて架空で、確率などは統計ではなく「ゲーム上の仮定」です。</li>
          <li>現実の人生や政策の効果を予測するものではありません。診断や相談の代わりにもなりません。</li>
          <li>家計や、気持ちが伝わらない場面が出てきます。いつでも中断できます。</li>
          <li>ログインは不要です。選んだ内容はどこにも送信しません。保存するかどうかは、はじめる前に選べます。</li>
          <li>
            ゲームの外で話したいこと、やってみたいことがあるときは、
            <Link href="/help/" className="underline">相談先のページ</Link>をいつでも開けます。
          </li>
        </ul>
      </section>
    </div>
  );
}
