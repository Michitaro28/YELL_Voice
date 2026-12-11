import { CONTENT } from '@/content';
import { RealityCards } from '@/components/Reality';
import { Reveal } from '@/components/Motion';
import { WorldIntro } from '@/components/WorldIntro';
import { Face } from '@/visual/Figure';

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
  const world = CONTENT.reality.filter((c) => c.placement.includes('world'));
  return (
    <div className="space-y-10">
      <section className="rounded-2xl border-2 border-ink bg-white p-5 sm:p-7">
        <h1 className="rise font-serif text-2xl font-bold sm:text-3xl">ゲームの外にも、あなたの人生がある。</h1>
        <p className="mt-2">話したいこと、やってみたいこと、変えてほしいことがあるとき、相談できる場所があります。</p>
        <p className="mt-2 text-sm text-muted">
          このページを見たことや、ゲームでの選択は、どこにも送信されません。相談するかどうかは、あなたが決めてかまいません。
        </p>
        <p className="mt-4 font-bold">いのちや安全に関わる緊急のときは、110番（警察）・119番（消防・救急）へ。</p>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          {[
            ['110', '警察', 'あぶない目にあった・あいそう', '#4a5bb0'],
            ['119', '消防・救急', 'けが・急な病気・火事', '#c0392b'],
          ].map(([num, who, when, color], i) => (
            <a
              key={num}
              href={`tel:${num}`}
              className="para-in flex items-center gap-4 rounded-xl border-2 p-4 transition hover:scale-[1.02]"
              style={{ borderColor: color, animationDelay: `${0.2 + i * 0.15}s` }}
            >
              <svg viewBox="0 0 40 40" className="h-12 w-12 shrink-0" aria-hidden="true">
                <circle cx="20" cy="20" r="19" fill={color} />
                <path className="lamp-sway" d="M14 11c-2 0-3 2-3 4 1 7 7 13 14 14 2 0 4-1 4-3l-1-3-4-1-2 2c-3-1-5-3-6-6l2-2-1-4z" fill="#fff" />
              </svg>
              <span>
                <span className="block font-mono text-3xl font-bold tabular-nums" style={{ color }}>
                  {num}
                </span>
                <span className="block font-bold">{who}</span>
                <span className="block text-sm text-muted">{when}</span>
              </span>
            </a>
          ))}
        </div>
      </section>

      <section aria-labelledby="contacts-h">
        <h2 id="contacts-h" className="text-lg font-bold">相談先</h2>
        {contacts.length === 0 ? (
          <div className="mt-2 rounded-xl border border-line bg-white p-4 text-sm">
            <div className="mb-3 flex items-center gap-3" aria-hidden="true">
              {(['teacher', 'supporter', 'guardian'] as const).map((l, i) => (
                <span key={l} className="floaty" style={{ animationDelay: `${i * 0.4}s` }}>
                  <Face look={l} className="h-12 w-12 ring-2 ring-line" />
                </span>
              ))}
              <span className="text-sm font-bold text-ink">身近な大人に、話してみることもできます</span>
            </div>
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

      {world.length > 0 && (
        <div className="space-y-4">
          <WorldIntro regions={[...new Set(world.map((c) => c.region).filter((r): r is string => !!r))]} />
          <RealityCards
            cards={world}
            heading="世界では？"
            lead="日本以外の国や地域の、子どもの声を支えるしくみと、子どもを取り巻く環境。日本とは制度も数え方もちがうので、そのまま比べることはできません。"
          />
        </div>
      )}

      <section aria-labelledby="rights-h">
        <h2 id="rights-h" className="text-lg font-bold">子どもの権利（このゲームに出てくるもの）</h2>
        <p className="mt-1 text-sm text-muted">
          子どもの権利条約の条文から。説明は暫定の要約で、公式訳・公的な解説との照合を予定しています。
          権利は、能力や成績、言うことを聞くかどうかに関係なく、すべての子どもにあります。
        </p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {CONTENT.rights.map((r, i) => (
            <Reveal as="li" key={r.article} delay={(i % 2) * 0.1} className="flex items-start gap-3 rounded-xl border border-line bg-white p-4">
              <RightIcon article={r.article} />
              <div>
                <p className="font-bold">
                  <span className="mr-1 text-sm text-muted">第{r.article}条</span>
                  {r.title}
                  {r.general_principle && <span className="ml-2 rounded-full bg-paper px-2 py-0.5 text-xs font-normal">一般原則</span>}
                </p>
                <p className="mt-1 text-sm">{r.plain}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      </section>
    </div>
  );
}

/** 条文の絵記号（装飾。意味は見出しと本文で伝える）。 */
function RightIcon({ article }: { article: number }) {
  const color = { 2: '#4a5bb0', 3: '#d9734e', 6: '#2f8a83', 12: '#d9734e', 16: '#4a5bb0', 31: '#2f8a83' }[article] ?? '#6b645c';
  return (
    <svg viewBox="0 0 40 40" className="h-12 w-12 shrink-0" aria-hidden="true">
      <circle cx="20" cy="20" r="19" fill={color} opacity="0.14" />
      <g fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        {article === 2 && <path d="M20 10v20M12 14h16M12 14l-4 8h8zM28 14l-4 8h8zM15 30h10" />}
        {article === 3 && <path d="M20 9l3 6.5 7 .8-5.2 4.8 1.5 7L20 24.5 13.7 28l1.5-7L10 16.3l7-.8z" />}
        {article === 6 && <path d="M20 31V18M20 20c-6 0-9-4-9-9 6 0 9 4 9 9zM20 23c5 0 8-3 8-8-5 0-8 3-8 8z" />}
        {article === 12 && (
          <>
            <path d="M9 11h22v13H18l-6 5v-5H9z" />
            <path d="M14 17.5h.01M20 17.5h.01M26 17.5h.01" strokeWidth="3" />
          </>
        )}
        {article === 16 && (
          <>
            <path d="M14 18v-3a6 6 0 0 1 12 0v3" />
            <rect x="11" y="18" width="18" height="12" rx="2.5" />
          </>
        )}
        {article === 31 && (
          <>
            <path d="M20 9c-6 0-11 5-11 10.5S13 30 18 30c2 0 2-2 1-3s0-3 2-3h3c4 0 7-2 7-6 0-5-5-9-11-9z" />
            <path d="M15 16h.01M20 13.5h.01M25 16h.01" strokeWidth="3.4" />
          </>
        )}
        {![2, 3, 6, 12, 16, 31].includes(article) && <circle cx="20" cy="20" r="8" />}
      </g>
    </svg>
  );
}
