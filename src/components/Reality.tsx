'use client';
/**
 * 「ゲームの外の、ほんとうのこと」のカード。現実の統計・国際文書・子どもアドボカシーの実践を、
 * 出典つきで、絵と動きで見せる。数字はかならず文字でも出す（絵だけに意味を持たせない）。
 */
import { useId } from 'react';
import type { RealityCard } from '@/schemas/content';
import { Face, type Look } from '@/visual/Figure';
import { CountFromZero, Reveal } from './EndingParts';

const ACCENT = '#d9734e';
const WHO_LOOK: Record<string, Look> = { child: 'child', caregiver: 'guardian', supporter: 'supporter', friend: 'friend' };

export function RealityCards({ cards, heading, lead }: { cards: RealityCard[]; heading: string; lead?: string }) {
  const hid = useId();
  if (cards.length === 0) return null;
  return (
    <section aria-labelledby={hid} className="space-y-4">
      <div className="text-center">
        <h2 id={hid} className="font-serif text-2xl font-bold">
          {heading}
        </h2>
        {lead && <p className="mt-1 text-sm text-muted">{lead}</p>}
      </div>
      <ul className="space-y-4">
        {cards.map((c, i) => (
          <li key={c.id}>
            <Reveal delay={i * 0.08}>
              <RealityCardView card={c} />
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function RealityCardView({ card }: { card: RealityCard }) {
  return (
    <article className="overflow-hidden rounded-2xl border-l-8 bg-white" style={{ borderColor: '#6b8fb3' }}>
      <div className="p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[#e3ecf5] px-2 py-0.5 text-xs font-bold text-[#36597d]">ほんとうのデータ・実践</span>
          {card.region && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#e6f2ec] px-2 py-0.5 text-xs font-bold text-[#2f6a45]">
              <GlobeIcon />
              {card.region}
            </span>
          )}
          {!card.verified && (
            <span className="rounded-full border border-[#c9a03a] px-2 py-0.5 text-xs text-[#7a5a1c]" title="出典の第二者確認がまだのため、公開版には表示されません">
              確認待ち（開発版のみ）
            </span>
          )}
        </div>
        <h3 className="mt-2 font-serif text-xl font-bold sm:text-2xl">{card.title}</h3>
        <p className="mt-2">{card.text}</p>
        {card.figure && (
          <div className="mt-4">
            <Figure figure={card.figure} />
          </div>
        )}
      </div>
      <div className="space-y-1 bg-paper px-5 py-3 text-xs text-muted">
        <p>{card.caveat}</p>
        <p>
          出典：{card.source.publisher}「{card.source.title}」{card.source.published ? `（${card.source.published}）` : ''}
          <a href={card.source.url} target="_blank" rel="noopener noreferrer" className="ml-1 underline">
            原典を見る（外部サイト）
          </a>
        </p>
      </div>
    </article>
  );
}

type Fig = NonNullable<RealityCard['figure']>;

const STEP_COLS: Record<number, string> = { 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-3', 4: 'sm:grid-cols-4', 5: 'sm:grid-cols-5' };

function GlobeIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.4">
        <circle cx="8" cy="8" r="6.3" />
        <path d="M1.7 8h12.6M8 1.7c2 2 2 10.6 0 12.6M8 1.7c-2 2-2 10.6 0 12.6" />
      </g>
    </svg>
  );
}

/**
 * 順位：「of か国」をマスの列にして、その国の位置まで印がすべっていく。左ほど上位。
 * 数字はかならず文字でも出す。
 */
function RankFigure({ figure }: { figure: Fig }) {
  const of = figure.of ?? 1;
  return (
    <div className="space-y-3">
      {figure.items.map((it, k) => {
        const v = it.value ?? 1;
        const pos = ((v - 0.5) / of) * 100;
        const good = v <= of / 3;
        const color = good ? '#2f8a83' : v > (of * 2) / 3 ? '#c0392b' : '#d9a441';
        return (
          <div key={k}>
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <span className="font-bold">{it.label}</span>
              <span className="tabular-nums">
                {of}か国中 <span className="font-serif text-xl font-bold" style={{ color }}>{v}</span>
                {figure.unit}
              </span>
            </div>
            <div className="relative mt-1 h-6" aria-hidden="true">
              <div className="absolute inset-x-0 top-1/2 flex -translate-y-1/2 gap-px">
                {Array.from({ length: of }, (_, i) => (
                  <span key={i} className="h-2 flex-1 rounded-sm" style={{ background: i === v - 1 ? color : '#eee7dc' }} />
                ))}
              </div>
              <span
                className="rank-slide absolute top-0 h-6 w-6 -translate-x-1/2 rounded-full border-2 border-white shadow"
                style={{ left: `${pos}%`, background: color, animationDelay: `${0.2 + k * 0.2}s` }}
              />
            </div>
          </div>
        );
      })}
      <p className="flex justify-between text-xs text-muted" aria-hidden="true">
        <span>← 上位</span>
        <span>下位 →</span>
      </p>
    </div>
  );
}

function Figure({ figure }: { figure: Fig }) {
  switch (figure.kind) {
    case 'pictogram':
      return (
        <div className="space-y-4">
          {figure.items.map((it, k) => (
            <Pictogram key={k} label={it.label ?? ''} value={it.value ?? 0} delay={k * 0.4} />
          ))}
          <p className="text-xs text-muted">人の形は、10人あたりのおよその人数です（四捨五入）。</p>
        </div>
      );
    case 'bars': {
      const max = Math.max(...figure.items.map((i) => i.value ?? 0), 1);
      return (
        <ul className="space-y-2">
          {figure.items.map((it, k) => (
            <li key={k}>
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span>{it.label}</span>
                <span className="font-bold tabular-nums">
                  {it.value}
                  {figure.unit}
                </span>
              </div>
              <div className="mt-1 h-3 overflow-hidden rounded-full bg-[#eee7dc]" aria-hidden="true">
                <div className="bar-grow h-full rounded-full" style={{ width: `${((it.value ?? 0) / max) * 100}%`, background: ACCENT, animationDelay: `${k * 0.12}s` }} />
              </div>
            </li>
          ))}
        </ul>
      );
    }
    case 'rank':
      return <RankFigure figure={figure} />;
    case 'number':
      return (
        <ul className="flex flex-wrap gap-3">
          {figure.items.map((it, k) => (
            <li key={k} className="min-w-[8rem] flex-1 rounded-xl bg-paper p-3 text-center">
              <p className="font-serif text-3xl font-bold" style={{ color: ACCENT }}>
                <CountFromZero value={it.value ?? 0} />
                <span className="sr-only">{it.value}</span>
                <span className="ml-0.5 text-base">{it.unit}</span>
              </p>
              <p className="text-xs text-muted">{it.label}</p>
            </li>
          ))}
        </ul>
      );
    case 'steps':
      return (
        <ol className={`grid gap-2 ${STEP_COLS[figure.items.length] ?? 'sm:grid-cols-5'}`}>
          {figure.items.map((it, k) => (
            <li key={k} className="rise relative rounded-xl bg-paper p-3" style={{ animationDelay: `${k * 0.15}s` }}>
              <span className="grid h-7 w-7 place-items-center rounded-full text-sm font-bold text-white" style={{ background: ACCENT }} aria-hidden="true">
                {k + 1}
              </span>
              <p className="mt-1 font-bold">{it.title}</p>
              <p className="text-xs">{it.text}</p>
            </li>
          ))}
        </ol>
      );
    case 'list':
      return (
        <ul className="grid gap-2 sm:grid-cols-2">
          {figure.items.map((it, k) => (
            <li key={k} className="rise flex items-start gap-3 rounded-xl bg-paper p-3" style={{ animationDelay: `${k * 0.1}s` }}>
              {it.who ? (
                <Face look={WHO_LOOK[it.who]!} className="h-11 w-11 border-2 border-white" />
              ) : it.who === null ? (
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-dashed border-[#b9ad98] text-lg text-[#b9ad98]" aria-hidden="true">
                  ？
                </span>
              ) : (
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold text-white" style={{ background: ACCENT }} aria-hidden="true">
                  {k + 1}
                </span>
              )}
              <div>
                <p className="font-bold">{it.title}</p>
                <p className="text-sm">{it.text}</p>
              </div>
            </li>
          ))}
        </ul>
      );
  }
}

/** 10人の人型で割合を見せる。 */
function Pictogram({ label, value, delay }: { label: string; value: number; delay: number }) {
  const filled = Math.round(value / 10);
  return (
    <div role="img" aria-label={`${label}：${value}%（10人のうち約${filled}人）`}>
      <div className="flex items-baseline justify-between text-sm">
        <span>{label}</span>
        <span className="font-serif text-2xl font-bold" style={{ color: ACCENT }}>
          {value}%
        </span>
      </div>
      <svg viewBox="0 0 300 40" className="mt-1 w-full max-w-md" aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => {
          const on = i < filled;
          return (
            <g key={i} transform={`translate(${15 + i * 30} 0)`}>
              <g className={on ? 'heart-pop' : ''} style={{ animationDelay: `${delay + i * 0.08}s` }}>
                <circle cx={0} cy={9} r={6} fill={on ? ACCENT : '#e2dacd'} />
                <path d="M-8,38 v-12 a8,8 0 0 1 16,0 v12 z" fill={on ? ACCENT : '#e2dacd'} />
              </g>
            </g>
          );
        })}
      </svg>
      <p className="text-xs text-muted">10人のうち、約{filled}人</p>
    </div>
  );
}
