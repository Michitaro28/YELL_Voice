import { WORKS } from '@/content';
import type { CompiledContent } from '@/schemas/content';
import { Reveal } from '@/components/Motion';
import { oddsText } from '@/engine/projection';
import { formatMoney } from '@/engine/text';

const SEG = ['#d9734e', '#2f8a83', '#4a5bb0', '#d9a441'];

export const metadata = { title: 'この作品について — YELL Voice（仮称）' };

const EVIDENCE_LABEL = { observed: '実測データ', research_estimate: '研究上の推定', game_assumption: 'ゲーム上の仮定' } as const;

export default function AboutPage() {
  const CONTENT = WORKS[0]!;
  return (
    <div className="space-y-8">
      <section>
        <h1 className="rise font-serif text-3xl font-bold">この作品について</h1>
        <p className="mt-2">
          子どもの権利が保障される／されない環境、声が届く／届かない過程、希望の実現を支える／妨げる社会を、3つの立場から体験するゲームの試作版です。
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
          <li>人物・団体・制度・地域はすべて架空です。実在の制度とは関係ありません。国ごとの作品も、その国の平均や典型を表すものではありません。</li>
          <li>現実の人生、政策の効果、個人の未来を予測するものではありません。</li>
          <li>サーバーへの送信、外部AI、外部の統計APIは使っていません。ゲームはこのブラウザの中だけで動きます。</li>
          <li>
            どの作品になるかは世界のたねで決まります。どの作品も同じ割合で選ばれます（人口の割合ではなく、ゲーム上の仮定です）。
          </li>
        </ul>
      </section>

      <section>
        <h2 className="text-lg font-bold">作品（{WORKS.length}）</h2>
        <p className="mt-1 text-sm text-muted">
          それぞれの作品の「世界をつくる仮定」は、検証済みの統計データではありません。すべて「ゲーム上の仮定」で、設定ファイルで変更できます。
        </p>
        <ul className="mt-3 space-y-3">
          {WORKS.map((w, i) => (
            <Reveal as="li" key={w.scenario.id} delay={(i % 3) * 0.08}>
              <WorkCard content={w} />
            </Reveal>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-lg font-bold">出典</h2>
        {CONTENT.sources.length === 0 ? (
          <p className="mt-1 text-sm">出典はまだありません。統計・制度データは調査と監修のあとで追加します。</p>
        ) : (
          <>
            <p className="mt-1 text-sm text-muted">
              ゲームの中の確率や設定には、まだ使っていません。エンディングと相談先ページの「ほんとうのデータ・実践」で紹介しています。
              「確認待ち」の出典は、第二者が原典を確認するまで公開版には表示しません。
            </p>
            <ul className="mt-3 space-y-2">
              {CONTENT.sources.map((s) => (
                <Reveal as="li" key={s.source_id} className="rounded-xl border border-line bg-white p-3 text-sm">
                  <p className="font-bold">
                    {s.title}
                    <span className={`ml-2 rounded-full px-2 py-0.5 text-xs font-normal ${s.review_status === 'verified' ? 'bg-[#dff0e4] text-[#2f6a45]' : 'bg-[#f6ecd2] text-[#7a5a1c]'}`}>
                      {s.review_status === 'verified' ? '確認済み' : s.review_status === 'candidate' ? '確認待ち' : '不採用'}
                    </span>
                  </p>
                  <p className="text-xs text-muted">
                    {s.publisher}
                    {s.published && `／${s.published}`}
                    {s.population && `／対象：${s.population}`}
                  </p>
                  {s.value && <p className="mt-1 text-xs">値：{s.value}</p>}
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-xs underline">
                    原典を見る（外部サイト）
                  </a>
                </Reveal>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}

function WorkCard({ content }: { content: CompiledContent }) {
  const sc = content.scenario;
  return (
    <details className="group rounded-xl border border-line bg-white p-4">
      <summary className="cursor-pointer list-none">
        <p className="flex flex-wrap items-baseline gap-2">
          <span className="rounded-full bg-ink px-2 py-0.5 text-xs font-bold text-white">{sc.work.country_name}</span>
          <span className="font-serif text-lg font-bold">{sc.title}</span>
          <span className="ml-auto text-xs text-muted group-open:hidden">▼ 仮定と資源を見る</span>
          <span className="ml-auto hidden text-xs text-muted group-open:inline">▲ とじる</span>
        </p>
        <p className="mt-1 text-sm">{sc.summary}</p>
      </summary>
      <p className="mt-2 text-xs text-muted">
        舞台：{sc.setting}／コンテンツ版：<code>{content.contentVersion}</code>
      </p>
      <h3 className="mt-4 font-bold">世界をつくる仮定</h3>
      <ul className="mt-2 grid gap-3 sm:grid-cols-2">
        {sc.generation.map((g) => {
          const total = g.options.reduce((a, o) => a + o.weight, 0);
          return (
            <li key={g.key} className="rounded-xl border border-line bg-paper/40 p-3">
              <p className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-bold">{g.title ?? g.key}</span>
                <span className="rounded-full bg-white px-2 py-0.5 text-xs">{EVIDENCE_LABEL[g.evidence_kind]}</span>
              </p>
              {/* 出やすさの帯（重みの割合）。色だけに頼らず、下に文字でも書く */}
              <div className="mt-3 flex h-4 overflow-hidden rounded-full bg-white" aria-hidden="true">
                {g.options.map((o, i) => (
                  <span
                    key={o.value}
                    className="block h-full border-r-2 border-white last:border-r-0"
                    style={{ width: `${(o.weight / total) * 100}%`, backgroundColor: SEG[i % SEG.length] }}
                  />
                ))}
              </div>
              <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                {g.options.map((o, i) => (
                  <li key={o.value} className="flex items-center gap-1.5">
                    <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: SEG[i % SEG.length] }} aria-hidden="true" />
                    {o.label ?? o.value}
                    <span className="text-xs text-muted">{oddsText(o.weight / total)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-muted">{g.note}</p>
            </li>
          );
        })}
      </ul>
      <h3 className="mt-4 font-bold">登場する社会資源（架空）</h3>
      <ul className="mt-2 grid gap-3 text-sm sm:grid-cols-3">
        {Object.values(content.resources).map((r) => (
          <li key={r.id} className="flex flex-col rounded-xl border border-line bg-paper/40 p-3">
            <p className="font-bold">{r.name}</p>
            <p className="mt-1 flex-1">{r.description}</p>
            <p className="mt-3 flex flex-wrap gap-1.5 text-xs">
              <span className={`rounded-full px-2 py-0.5 font-bold ${r.cost_yen === 0 ? 'bg-[#dff0e4] text-[#2f6a45]' : 'bg-[#fbe7dc] text-[#8a3d1c]'}`}>
                {r.cost_yen === 0 ? '無料' : formatMoney(content, r.cost_yen)}
              </span>
              <span className="rounded-full bg-white px-2 py-0.5">{r.distance}</span>
              <span className="rounded-full bg-white px-2 py-0.5">定員 {r.capacity}</span>
            </p>
          </li>
        ))}
      </ul>
    </details>
  );
}
