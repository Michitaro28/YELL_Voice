import { CONTENT } from '@/content';

export const metadata = { title: 'この作品について — YELL Voice（仮称）' };

const EVIDENCE_LABEL = { observed: '実測データ', research_estimate: '研究上の推定', game_assumption: 'ゲーム上の仮定' } as const;

export default function AboutPage() {
  const sc = CONTENT.scenario;
  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-2xl font-bold">この作品について</h1>
        <p className="mt-2">
          子どもの権利が保障される／されない環境、声が届く／届かない過程、希望の実現を支える／妨げる社会を、3つの立場から体験するゲームの試作版です。
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
          <li>人物・団体・制度・地域はすべて架空です。実在の制度とは関係ありません。</li>
          <li>現実の人生、政策の効果、個人の未来を予測するものではありません。</li>
          <li>サーバーへの送信、外部AI、外部の統計APIは使っていません。ゲームはこのブラウザの中だけで動きます。</li>
          <li>コンテンツ版：<code>{CONTENT.contentVersion}</code></li>
        </ul>
      </section>

      <section>
        <h2 className="text-lg font-bold">世界をつくる仮定</h2>
        <p className="mt-1 text-sm text-muted">
          現時点では、検証済みの統計データは使っていません。以下はすべて「ゲーム上の仮定」で、設定ファイルで変更できます。
        </p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full border-collapse bg-white text-sm">
            <thead>
              <tr className="border-b border-line text-left">
                <th className="p-2">項目</th>
                <th className="p-2">種類</th>
                <th className="p-2">選択肢（重み）</th>
                <th className="p-2">説明</th>
              </tr>
            </thead>
            <tbody>
              {sc.generation.map((g) => (
                <tr key={g.key} className="border-b border-line align-top">
                  <td className="p-2 font-mono text-xs">{g.key}</td>
                  <td className="p-2">{EVIDENCE_LABEL[g.evidence_kind]}</td>
                  <td className="p-2">{g.options.map((o) => `${o.value}（${o.weight}）`).join('、')}</td>
                  <td className="p-2">{g.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="text-lg font-bold">登場する社会資源（架空）</h2>
        <ul className="mt-2 space-y-2 text-sm">
          {Object.values(CONTENT.resources).map((r) => (
            <li key={r.id} className="rounded border border-line bg-white p-3">
              <p className="font-bold">{r.name}</p>
              <p>{r.description}</p>
              <p className="text-xs text-muted">
                費用 {r.cost_yen.toLocaleString('ja-JP')}円／{r.distance}／定員 {r.capacity}／{EVIDENCE_LABEL[r.evidence_kind]}
              </p>
            </li>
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
                <li key={s.source_id} className="rounded border border-line bg-white p-3 text-sm">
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
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}
