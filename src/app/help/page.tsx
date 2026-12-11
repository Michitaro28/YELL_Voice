import { CONTENT } from '@/content';
import { RealityCards } from '@/components/Reality';

export const metadata = { title: '権利と相談先 — YELL Voice（仮称）' };

const TOPICS = [
  ['listen', '話を聞いてほしい'],
  ['realize', 'やりたいことを実現したい'],
  ['rights', '権利を知りたい'],
  ['find', '相談先を探したい'],
  ['support_others', '子どもの声を支えたい'],
] as const;

export default function HelpPage() {
  const contacts = CONTENT.contacts; // ビルド時に確認済み（verified）のものだけが入る
  return (
    <div className="space-y-10">
      <section className="rounded-lg border-2 border-ink bg-white p-5">
        <h1 className="text-xl font-bold">ゲームの外にも、あなたの人生がある。</h1>
        <p className="mt-2">話したいこと、やってみたいこと、変えてほしいことがあるとき、相談できる場所があります。</p>
        <p className="mt-2 text-sm text-muted">
          このページを見たことや、ゲームでの選択は、どこにも送信されません。相談するかどうかは、あなたが決めてかまいません。
        </p>
        <p className="mt-3 rounded bg-paper p-3 font-bold">
          いのちや安全に関わる緊急のときは、110番（警察）・119番（消防・救急）へ。
        </p>
      </section>

      <section aria-labelledby="contacts-h">
        <h2 id="contacts-h" className="text-lg font-bold">相談先</h2>
        {contacts.length === 0 ? (
          <div className="mt-2 rounded-lg border border-line bg-white p-4 text-sm">
            <p>
              掲載する相談窓口は、対象年齢・受付時間・料金・秘密の守られ方などを公式の情報で確認してから載せる方針です。
              現在、確認作業中のため、一覧はまだ掲載していません。
            </p>
            <p className="mt-2">
              それまでのあいだは、学校の先生やスクールカウンセラー、身近な信頼できる大人に話してみることもできます。
            </p>
          </div>
        ) : (
          TOPICS.map(([topic, label]) => {
            const list = contacts.filter((c) => c.topics.includes(topic));
            if (list.length === 0) return null;
            return (
              <div key={topic} className="mt-4">
                <h3 className="font-bold">{label}</h3>
                <ul className="mt-2 space-y-3">
                  {list.map((c) => (
                    <li key={c.id} className="rounded-lg border border-line bg-white p-4 text-sm">
                      <p className="font-bold">{c.name}</p>
                      <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3">
                        <dt>対象</dt><dd>{c.target_age}</dd>
                        <dt>受付</dt><dd>{c.hours}</dd>
                        <dt>料金</dt><dd>{c.fee}</dd>
                        <dt>方法</dt><dd>{c.how_to_use}</dd>
                        <dt>秘密</dt><dd>{c.confidentiality}</dd>
                        {c.phone && (<><dt>電話</dt><dd>{c.phone}</dd></>)}
                      </dl>
                      {c.url && (
                        <a href={c.url} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" className="mt-2 inline-block underline">
                          {c.name} のサイト（外部サイトが開きます）
                        </a>
                      )}
                      <p className="mt-1 text-xs text-muted">{c.emergency_note}／情報の確認日：{c.checked_at}</p>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })
        )}
      </section>

      <RealityCards
        cards={CONTENT.reality.filter((c) => c.placement.includes('help'))}
        heading="子どもアドボカシーって？"
        lead="子どもの声を聴き、子どもと一緒に声をあげること。現実の取り組みから紹介します。"
      />

      <section aria-labelledby="rights-h">
        <h2 id="rights-h" className="text-lg font-bold">子どもの権利（このゲームに出てくるもの）</h2>
        <p className="mt-1 text-sm text-muted">
          子どもの権利条約の条文から。説明は暫定の要約で、公式訳・公的な解説との照合を予定しています。
          権利は、能力や成績、言うことを聞くかどうかに関係なく、すべての子どもにあります。
        </p>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {CONTENT.rights.map((r) => (
            <li key={r.article} className="rounded-lg border border-line bg-white p-4">
              <p className="font-bold">
                第{r.article}条 {r.title}
                {r.general_principle && <span className="ml-2 rounded bg-paper px-2 text-xs font-normal">一般原則</span>}
              </p>
              <p className="mt-1 text-sm">{r.plain}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
