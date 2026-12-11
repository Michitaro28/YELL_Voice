'use client';
/** 状況パネルの絵（時間・お金・関係・希望・夏のカレンダー）。数値の意味は文字でも必ず併記する。 */
import { useEffect, useRef, useState } from 'react';
import type { CompiledContent, Role } from '@/schemas/content';
import { useSettings } from '@/stores/settings';
import { monthDate } from './Stage';

const ROLE_COLOR: Record<Role, string> = { child: '#d9734e', caregiver: '#2f8a83', supporter: '#4a5bb0' };

/** 数が変わったとき、なめらかに数え上げる（動きを減らす設定では即時）。 */
export function useCountUp(value: number, ms = 700) {
  const reduce = useSettings((s) => s.reduceMotion);
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = from.current;
    from.current = value;
    const prefersReduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce || prefersReduce || start === value) {
      setShown(value);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      const eased = 1 - Math.pow(1 - k, 3);
      setShown(Math.round(start + (value - start) * eased));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, ms, reduce]);
  return shown;
}

/** 今週の時間。1時間を砂時計ひとつで表す。 */
export function HoursPips({ hours, weekly, role }: { hours: number; weekly: number; role: Role }) {
  const prev = useRef(hours);
  const lost = prev.current > hours ? prev.current - hours : 0;
  useEffect(() => {
    prev.current = hours;
  }, [hours]);
  return (
    <div className="flex flex-wrap gap-1" aria-hidden="true">
      {Array.from({ length: weekly }, (_, i) => {
        const filled = i < hours;
        const justUsed = !filled && i < hours + lost;
        return (
          <svg key={`${i}-${hours}`} viewBox="0 0 12 16" className={`h-5 w-4 ${justUsed ? 'pip-used' : ''}`}>
            <path d="M2,1 h8 M2,15 h8" stroke="#8a7a66" strokeWidth={1.4} strokeLinecap="round" />
            <path d="M3,2 q0,5 3,6 q-3,1 -3,6 h6 q0,-5 -3,-6 q3,-1 3,-6 z" fill={filled ? '#fff' : '#f1ede6'} stroke="#8a7a66" strokeWidth={0.8} />
            {filled && <path d="M4,11 q2,-2 4,0 v2.5 h-4 z" fill={ROLE_COLOR[role]} />}
            {filled && <path d="M4.2,3.5 h3.6 q-0.5,2.5 -1.8,3.2 q-1.3,-0.7 -1.8,-3.2 z" fill={ROLE_COLOR[role]} opacity={0.55} />}
          </svg>
        );
      })}
    </div>
  );
}

/** お金。硬貨ひとつ = 2,000円の積み上げで表す（上限15枚）。 */
export function MoneyCoins({ money, coin = 2000, format = (n: number) => `${n.toLocaleString('ja-JP')} 円` }: { money: number; coin?: number; format?: (n: number) => string }) {
  const shown = useCountUp(money);
  const coins = Math.min(15, Math.ceil(money / coin));
  return (
    <div className="flex items-end gap-3">
      <svg viewBox="0 0 40 64" className="h-16 w-10 shrink-0" aria-hidden="true">
        {Array.from({ length: coins }, (_, i) => (
          <g key={i} className="coin-drop" style={{ animationDelay: `${i * 0.03}s` }}>
            <ellipse cx={20} cy={60 - i * 3.6} rx={13} ry={3.4} fill="#d9a441" stroke="#a87a26" strokeWidth={0.6} />
            <ellipse cx={20} cy={59.2 - i * 3.6} rx={9} ry={1.8} fill="#ecc46a" />
          </g>
        ))}
      </svg>
      <p className="text-lg font-bold tabular-nums">{format(shown)}</p>
    </div>
  );
}

/** 関係の近さ（0〜5）を点で表す。 */
export function TrustDots({ level, color = '#d9734e' }: { level: number; color?: string }) {
  return (
    <span className="inline-flex gap-0.5 align-middle" aria-hidden="true">
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} className="inline-block h-2 w-2 rounded-full transition-colors duration-500" style={{ background: i < level ? color : '#e6e0d5' }} />
      ))}
    </span>
  );
}

type PlantStage = 'forming' | 'formed' | 'held' | 'changed' | 'withdrawn' | 'realized' | 'continuing';

/** 希望を植物で表す: 種 → 芽 → つぼみ → 花。しまっている・やめた・変わった、も形で表す。 */
export function HopePlant({ status, size = 72 }: { status: PlantStage | string | undefined; size?: number }) {
  const s = (status ?? 'forming') as PlantStage;
  return (
    <svg viewBox="0 0 60 60" width={size} height={size} aria-hidden="true" key={s}>
      <ellipse cx={30} cy={53} rx={18} ry={4} fill="#b88e66" />
      <path d="M14,53 q16,-6 32,0" fill="#9c7552" />
      <g className="plant-grow" style={{ transformOrigin: '30px 52px' }}>
        {s === 'forming' && (
          <>
            <ellipse cx={30} cy={50} rx={3.5} ry={2.5} fill="#7a5a3a" />
            <path d="M30,48 q0,-5 3,-7" stroke="#79b07a" strokeWidth={1.6} fill="none" strokeLinecap="round" />
          </>
        )}
        {s !== 'forming' && (
          <path
            d={s === 'withdrawn' ? 'M30,52 q1,-12 8,-16' : 'M30,52 v-26'}
            stroke={s === 'withdrawn' ? '#a8a27a' : '#5b9460'}
            strokeWidth={2}
            fill="none"
            strokeLinecap="round"
          />
        )}
        {(s === 'formed' || s === 'held') && (
          <>
            <ellipse cx={24} cy={36} rx={6} ry={3} fill="#79b07a" transform="rotate(-25 24 36)" />
            <ellipse cx={36} cy={32} rx={6} ry={3} fill="#6aa06a" transform="rotate(25 36 32)" />
          </>
        )}
        {s === 'held' && <ellipse cx={30} cy={24} rx={4} ry={6} fill="#e9a27a" />}
        {s === 'formed' && <circle cx={30} cy={25} r={2.5} fill="#e9c46a" />}
        {(s === 'realized' || s === 'continuing' || s === 'changed') && (
          <>
            <ellipse cx={23} cy={40} rx={6} ry={3} fill="#79b07a" transform="rotate(-25 23 40)" />
            <ellipse cx={37} cy={37} rx={6} ry={3} fill="#6aa06a" transform="rotate(25 37 37)" />
            <g className="bloom" style={{ transformOrigin: '30px 22px' }}>
              {Array.from({ length: 6 }, (_, i) => (
                <ellipse
                  key={i}
                  cx={30 + Math.cos((i * Math.PI) / 3) * 6}
                  cy={22 + Math.sin((i * Math.PI) / 3) * 6}
                  rx={4.5}
                  ry={4.5}
                  fill={s === 'changed' ? '#7d8fd6' : '#f29b6b'}
                />
              ))}
              <circle cx={30} cy={22} r={3.6} fill="#f6d36b" />
            </g>
          </>
        )}
        {s === 'continuing' && <ellipse cx={40} cy={30} rx={2.6} ry={4} fill="#f29b6b" transform="rotate(30 40 30)" />}
        {s === 'withdrawn' && <ellipse cx={39} cy={36} rx={5} ry={2.4} fill="#c2b98a" transform="rotate(30 39 36)" />}
        {s === 'realized' &&
          [0, 1, 2].map((i) => (
            <path key={i} className="sparkle" style={{ animationDelay: `${i * 0.5}s` }} d={`M${16 + i * 14},${10 + (i % 2) * 6} l1,2.5 l2.5,1 l-2.5,1 l-1,2.5 l-1,-2.5 l-2.5,-1 l2.5,-1 z`} fill="#e9b949" />
          ))}
      </g>
    </svg>
  );
}

/** 受け取った言葉（他者の希望は、本人の内面ではなく「受け取ったもの」として表す）。 */
export function LetterIcon({ size = 40 }: { size?: number }) {
  return (
    <svg viewBox="0 0 40 30" width={size} height={(size * 3) / 4} aria-hidden="true" className="letter-in">
      <rect x={2} y={4} width={36} height={24} rx={2} fill="#fff" stroke="#c9b48a" />
      <path d="M2,6 l18,12 l18,-12" fill="none" stroke="#c9b48a" />
      <circle cx={30} cy={22} r={3} fill="#d9734e" opacity={0.8} />
    </svg>
  );
}

export type CalendarMark = { day: number; label: string; strong?: boolean };

/**
 * 夏のカレンダー。1日を1マスで並べ、過ぎた日・今日・自分の視点で出来事のあった日を示す。
 */
export function SummerCalendar({
  content,
  today,
  role,
  marks,
  deadlineDay,
  ended = false,
}: {
  content: CompiledContent;
  today: number;
  role: Role;
  marks: CalendarMark[];
  deadlineDay?: number;
  ended?: boolean;
}) {
  const total = content.scenario.end_day;
  const rows = new Map<number, { day: number; date: number }[]>();
  for (let d = 0; d <= total; d++) {
    const { month, date } = monthDate(content, d);
    if (!rows.has(month)) rows.set(month, []);
    rows.get(month)!.push({ day: d, date });
  }
  const markOf = new Map<number, CalendarMark[]>();
  for (const m of marks) markOf.set(m.day, [...(markOf.get(m.day) ?? []), m]);
  const { month: tm, date: td } = monthDate(content, today);
  const color = ROLE_COLOR[role];
  return (
    <div role="img" aria-label={`この${content.scenario.work.season}のカレンダー。${ended ? `${content.scenario.work.season}が終わった。` : `今日は${tm}月${td}日。`}出来事のあった日：${marks.length}日。`}>
      <div className="space-y-1">
        {[...rows.entries()].map(([month, days]) => (
          <div key={month} className="flex items-center gap-1.5">
            <span className="w-7 shrink-0 text-right text-[10px] text-muted">{month}月</span>
            <div className="grid flex-1 gap-[2px]" style={{ gridTemplateColumns: 'repeat(31, minmax(0, 1fr))' }}>
              {days.map(({ day, date }) => {
                const past = day < today || ended;
                const isToday = day === today && !ended;
                const ms = markOf.get(day);
                return (
                  <span
                    key={day}
                    title={`${month}月${date}日${ms ? `：${ms.map((m) => m.label).join('、')}` : ''}${day === deadlineDay ? `（${content.scenario.work.deadline_label ?? '締切'}）` : ''}`}
                    className={`relative aspect-square rounded-[2px] ${isToday ? 'cal-today' : ''}`}
                    style={{
                      background: ms ? color : past ? `${color}33` : '#efe9de',
                      opacity: ms && !ms.some((m) => m.strong) ? 0.75 : 1,
                      outline: isToday ? `1.5px solid ${color}` : day === deadlineDay ? '1.5px solid #d9534f' : undefined,
                      outlineOffset: 1,
                    }}
                  >
                    {day === deadlineDay && <span className="absolute -top-2 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-[#d9534f]" />}
                  </span>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
