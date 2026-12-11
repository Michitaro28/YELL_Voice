'use client';
/** トップページの「あそびかた」：3つのステップを、動く小さな図で見せる。 */
import { Face } from '@/visual/Figure';
import { LockIcon } from '@/visual/PremiseIcon';
import { Reveal } from './Motion';

const STEPS = [
  { n: 1, title: '国と立場が決まる', text: '世界のたねで、国と物語と立場が決まる。子ども・養育者・支援者のだれかとして生きる。', art: <ThreeFaces /> },
  { n: 2, title: '出来事に向きあう', text: '自分で選べることも、選べないこともある。前提も人それぞれ。', art: <Choices /> },
  { n: 3, title: '声のゆくえを見る', text: 'だれが話を聞いた？ 決めた理由は本人に返ってきた？ 自分が見た場面でふり返ろう。', art: <VoicePath /> },
];

export function HowToPlay() {
  return (
    <section aria-labelledby="how-h">
      <h2 id="how-h" className="text-center font-serif text-2xl font-bold">
        あそびかた
      </h2>
      <p className="mx-auto mt-3 max-w-2xl leading-relaxed">「自分で言いたい。でも、一緒にいてほしい」。そんなとき、どんな手助けができるだろう。子どもの言葉を聞き、本人が望む形で思いを伝えたり、決めごとに加わったりできるよう支えることを、子どもアドボカシーといいます。</p>
      <ol className="mt-5 grid gap-4 sm:grid-cols-3">
        {STEPS.map((s, i) => (
          <Reveal as="li" key={s.n} delay={i * 0.15} className="relative rounded-2xl border-2 border-line bg-white p-4 text-center">
            <span className="absolute -top-3 left-4 flex h-8 w-8 items-center justify-center rounded-full bg-ink text-sm font-bold text-white">{s.n}</span>
            <div className="mx-auto flex h-24 items-center justify-center">{s.art}</div>
            <h3 className="mt-2 font-bold">{s.title}</h3>
            <p className="mt-1 text-sm text-muted">{s.text}</p>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}

function ThreeFaces() {
  return (
    <div className="flex items-end gap-2" aria-hidden="true">
      <span className="floaty" style={{ animationDelay: '0s' }}>
        <Face look="guardian" className="h-14 w-14 ring-2 ring-caregiver" />
      </span>
      <span className="floaty" style={{ animationDelay: '.4s' }}>
        <Face look="child" className="h-16 w-16 ring-4 ring-child" />
      </span>
      <span className="floaty" style={{ animationDelay: '.8s' }}>
        <Face look="supporter" className="h-14 w-14 ring-2 ring-supporter" />
      </span>
    </div>
  );
}

function Choices() {
  return (
    <div className="w-40 space-y-1.5 text-left text-xs" aria-hidden="true">
      <div className="para-in rounded-md border-2 border-ink bg-white px-2 py-1 font-bold" style={{ animationDelay: '.2s' }}>
        話してみる
      </div>
      <div className="para-in rounded-md border-2 border-ink bg-white px-2 py-1 font-bold" style={{ animationDelay: '.4s' }}>
        今日はやめておく
      </div>
      <div className="para-in flex items-center gap-1 rounded-md border-2 border-dashed border-stone-300 bg-stone-100 px-2 py-1 text-muted" style={{ animationDelay: '.6s' }}>
        <LockIcon size={14} className="lock-shake" />
        <span className="line-through">お金で解決する</span>
      </div>
    </div>
  );
}

function VoicePath() {
  return (
    <svg viewBox="0 0 160 80" className="h-24 w-44" aria-hidden="true">
      <path id="how-path" d="M20 60 C 50 0, 110 0, 140 60" fill="none" stroke="#d9734e" strokeWidth="3" strokeDasharray="4 6" strokeLinecap="round" />
      <circle cx="20" cy="62" r="9" fill="#d9734e" />
      <circle cx="140" cy="62" r="9" fill="#2f8a83" />
      <g className="dot-travel" style={{ offsetPath: "path('M20 60 C 50 0, 110 0, 140 60')" }}>
        <rect x="-12" y="-9" width="24" height="16" rx="6" fill="#fff" stroke="#d9734e" strokeWidth="2" />
        <circle cx="-5" cy="-1" r="1.6" fill="#d9734e" />
        <circle cx="0" cy="-1" r="1.6" fill="#d9734e" />
        <circle cx="5" cy="-1" r="1.6" fill="#d9734e" />
      </g>
    </svg>
  );
}
