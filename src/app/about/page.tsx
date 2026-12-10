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
        <p className="mt-1 text-sm">
          {CONTENT.sources.length === 0
            ? '検証済みの出典はまだありません。統計・制度データは調査と監修のあとで追加します。'
            : `${CONTENT.sources.length}件の出典を登録しています。`}
        </p>
      </section>
    </div>
  );
}
