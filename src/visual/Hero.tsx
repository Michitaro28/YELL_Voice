/**
 * トップページの絵: 3つの立場の人物と、子どもの声が大人へ伸びていく様子（くり返し）。
 * 動きを減らす設定では、線が引き終わった静止画になる。
 */
import { Figure, type Look } from './Figure';

const PEOPLE: { look: Look; x: number; label: string }[] = [
  { look: 'mother', x: 170, label: '親・養育者' },
  { look: 'child', x: 300, label: '子ども' },
  { look: 'supporter', x: 430, label: '支援者' },
];

export function HeroScene() {
  const ground = 200;
  return (
    <svg viewBox="0 0 600 230" className="mx-auto block w-full max-w-3xl" role="img" aria-label="子ども・親・支援者の3人。子どもの声が、両側の大人へ届いていく絵。">
      <defs>
        <linearGradient id="hero-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbf8f2" />
          <stop offset="1" stopColor="#f3e7d3" />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={600} height={230} fill="url(#hero-sky)" />
      <circle cx={505} cy={60} r={26} fill="#f6d9a0" opacity={0.7} />
      <path d="M0,170 l40,-14 l30,8 l40,-20 l50,14 l60,-10 l50,12 l70,-16 l50,10 l60,-8 l70,14 l80,-10 v40 h-600 z" fill="#e6d8c0" />
      {[60, 92, 120, 470, 500, 540].map((x, i) => (
        <rect key={x} x={x} y={148 - (i % 3) * 10} width={18} height={30 + (i % 3) * 10} fill="#ddcdb2" />
      ))}
      <rect x={0} y={ground} width={600} height={30} fill="#d9c4a2" />
      {/* 声の線（子ども → 大人） */}
      {[170, 430].map((tx, i) => (
        <g key={tx}>
          <path
            d={`M300,128 Q${(300 + tx) / 2},${70} ${tx},120`}
            pathLength={1}
            fill="none"
            stroke="#d9734e"
            strokeWidth={2.5}
            strokeLinecap="round"
            className="voice-loop"
            style={{ animationDelay: `${i * 1.6}s` }}
          />
          <g className="pop-loop" style={{ animationDelay: `${i * 1.6}s`, transformOrigin: `${tx}px 108px` }}>
            <circle cx={tx} cy={108} r={9} fill="#fff4d6" stroke="#e9b949" strokeWidth={1.5} />
            <text x={tx} y={112.5} textAnchor="middle" fontSize={12} fontWeight={700} fill="#b4532a">
              !
            </text>
          </g>
        </g>
      ))}
      <g className="bubble-float">
        <rect x={312} y={92} width={40} height={20} rx={10} fill="#fff" stroke="#d9734e" />
        <path d="M322,112 l3,6 l4,-6" fill="#fff" stroke="#d9734e" />
        {[0, 1, 2].map((i) => (
          <circle key={i} className="dot-bounce" style={{ animationDelay: `${i * 0.15}s` }} cx={324 + i * 8} cy={102} r={2} fill="#d9734e" />
        ))}
      </g>
      {PEOPLE.map((p, i) => (
        <g key={p.look} transform={`translate(${p.x} ${ground}) scale(1.55) translate(${-p.x} ${-ground})`}>
          <Figure look={p.look} x={p.x} y={ground} facing={p.x < 300 ? 1 : p.x > 300 ? -1 : 1} delay={i * 0.7} label={p.label} />
        </g>
      ))}
    </svg>
  );
}

/** 視点選びのカード用の小さな人物。 */
export function Portrait({ look, className = 'h-20 w-12' }: { look: Look; className?: string }) {
  return (
    <svg viewBox="-24 -84 48 90" className={`${className} shrink-0`} aria-hidden="true">
      <Figure look={look} x={0} y={0} />
    </svg>
  );
}
