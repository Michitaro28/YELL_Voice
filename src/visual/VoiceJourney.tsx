'use client';
/**
 * エンディングの「声のゆくえ」図。気持ちが生まれてから、結果や理由が本人に返されるまでの道のりを、
 * 届いた段階まで線が伸びる形で示す。点数ではなく、どこで止まったか・何が起きたかを見せる。
 */
import type { Summary } from '@/engine/summary';

const STEPS: { key: keyof Summary; label: string }[] = [
  { key: 'formed', label: '気持ちが生まれた' },
  { key: 'expressed', label: '言葉にした' },
  { key: 'received', label: '受け止められた' },
  { key: 'reached_decider', label: '決める人に届いた' },
  { key: 'considered', label: '考えてもらえた' },
  { key: 'explained', label: '結果や理由が\n返ってきた' },
];

export function VoiceJourney({ summary, color = '#d9734e', name = 'ハル', season = '夏' }: { summary: Summary; color?: string; name?: string; season?: string }) {
  // 実現したときは、結果そのものが本人に返っている
  const reached = STEPS.map((s) => (s.key === 'explained' ? summary.explained || summary.realized : summary[s.key]));
  let stop = reached.findIndex((r) => !r);
  if (stop === -1) stop = STEPS.length;
  const n = STEPS.length;
  const x = (i: number) => 60 + (i * 480) / (n - 1);
  const badges: { at: number; text: string }[] = [];
  if (summary.rewritten) badges.push({ at: 2, text: '別の希望に書き換えられた' });
  if (summary.consent_bypassed) badges.push({ at: 3, text: '本人の同意なく話が進んだ' });
  if (summary.dismissed) badges.push({ at: 4, text: '聞き入れられなかった' });
  if (summary.promise_dropped) badges.push({ at: 4, text: '約束が果たされなかった' });

  // 話さないことも本人の選択として尊重する（「失敗」として描かない）
  const summaryText =
    stop === n
      ? `${name}の声は、最後まで道をたどった。`
      : stop === 1
        ? `${name}は、この${season}、気持ちを胸にしまっておいた。`
        : `${name}の声は「${plain(STEPS[stop - 1]?.label ?? 'はじまり')}」のところまで進み、「${plain(STEPS[stop]!.label)}」の手前で止まった。`;

  return (
    <figure className="rounded-xl border border-line bg-white p-4">
      <figcaption className="mb-2 font-serif text-lg font-bold">声のゆくえ</figcaption>
      <ol className="space-y-0 sm:hidden" aria-label={summaryText}>
        {STEPS.map((s, i) => {
          const ok = i < stop;
          const badge = badges.filter((b) => b.at === i);
          return (
            <li key={s.key} className="rise flex gap-3" style={{ animationDelay: `${0.25 * i}s` }}>
              <div className="flex flex-col items-center">
                <span
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 text-sm font-bold text-white"
                  style={{ background: ok ? color : '#fff', borderColor: ok ? color : '#c9c2b4' }}
                  aria-hidden="true"
                >
                  {ok ? '✓' : ''}
                </span>
                {i < n - 1 && <span className="w-1 flex-1 rounded" style={{ minHeight: 14, background: i + 1 < stop ? color : '#e6e0d5' }} />}
              </div>
              <div className="pb-3">
                <p className={ok ? 'font-bold' : 'text-muted'}>
                  {plain(s.label)}
                  {i === stop && <span className="ml-2 text-xs text-muted">← {stop === 1 ? 'ここでとどまった' : 'ここで止まった'}</span>}
                </p>
                {badge.map((b) => (
                  <span key={b.text} className="mt-1 inline-block rounded-full border border-[#b9ad98] bg-[#f3eee6] px-2 text-xs">
                    {b.text}
                  </span>
                ))}
              </div>
            </li>
          );
        })}
      </ol>
      <svg viewBox={`0 14 600 ${badges.length === 0 ? 106 : badges.length === 1 ? 128 : 148}`} className="hidden w-full sm:block" role="img" aria-label={`${summaryText}${badges.map((b) => b.text).join('。')}`}>
        <line x1={x(0)} y1={60} x2={x(n - 1)} y2={60} stroke="#e6e0d5" strokeWidth={4} strokeLinecap="round" strokeDasharray="2 8" />
        {stop > 0 && (
          <line
            x1={x(0)}
            y1={60}
            x2={x(Math.min(stop, n) - 1)}
            y2={60}
            stroke={color}
            strokeWidth={4}
            strokeLinecap="round"
            pathLength={1}
            className="draw-line"
            style={{ animationDuration: `${0.4 * stop + 0.4}s` }}
          />
        )}
        {STEPS.map((s, i) => {
          const ok = i < stop;
          return (
            <g key={s.key} className="rise" style={{ animationDelay: `${0.4 * i}s` }}>
              <circle cx={x(i)} cy={60} r={ok ? 11 : 9} fill={ok ? color : '#fff'} stroke={ok ? color : '#c9c2b4'} strokeWidth={2} />
              {ok && <path d={`M${x(i) - 4.5},60 l3,3.5 l6,-7`} stroke="#fff" strokeWidth={2} fill="none" strokeLinecap="round" />}
              <text x={x(i)} y={90} textAnchor="middle" fontSize={11} fill={ok ? '#1f2430' : '#8a8578'} fontWeight={ok ? 700 : 400}>
                {s.label.split('\n').map((line, j) => (
                  <tspan key={j} x={x(i)} dy={j === 0 ? 0 : 14}>
                    {line}
                  </tspan>
                ))}
              </text>
            </g>
          );
        })}
        {/* 声（吹き出し）が、届いたところまで道をたどって進む */}
        <g
          className="voice-travel"
          style={{ ['--dx' as string]: `${x(Math.max(stop, 1) - 1) - x(0)}px`, animationDuration: `${0.4 * stop + 0.4}s` } as React.CSSProperties}
        >
          <g className="bubble-float">
            <path
              d={`M${x(0) - 14},20 h28 a5,5 0 0 1 5,5 v10 a5,5 0 0 1 -5,5 h-10 l-4,6 l-4,-6 h-10 a5,5 0 0 1 -5,-5 v-10 a5,5 0 0 1 5,-5 z`}
              fill="#fff"
              stroke={color}
              strokeWidth={2}
            />
            {[-6, 0, 6].map((d) => (
              <circle key={d} cx={x(0) + d} cy={30} r={1.8} fill={color} />
            ))}
          </g>
        </g>
        {stop < n && (
          <g className="rise" style={{ animationDelay: `${0.4 * stop + 0.4}s` }}>
            <path d={`M${x(stop) - 22},48 l8,12 l-8,12`} stroke="#9aa3ad" strokeWidth={2} fill="none" />
            <text x={x(stop) - 22} y={38} textAnchor="middle" fontSize={10} fill="#6b7280">
              {stop === 1 ? 'ここでとどまった' : 'ここで止まった'}
            </text>
          </g>
        )}
        {badges.map((b, i) => (
          <g key={b.text} className="rise" style={{ animationDelay: `${0.4 * n + i * 0.3}s` }}>
            <rect x={x(b.at) - b.text.length * 5.5 - 6} y={112 + (i % 2) * 20} width={b.text.length * 11 + 12} height={18} rx={9} fill="#f3eee6" stroke="#b9ad98" />
            <text x={x(b.at)} y={125 + (i % 2) * 20} textAnchor="middle" fontSize={10.5} fill="#5b5346">
              {b.text}
            </text>
          </g>
        ))}
      </svg>
      <p className="mt-1 text-sm text-muted">{summaryText}</p>
    </figure>
  );
}

function plain(label: string) {
  return label.replace('\n', '');
}
