'use client';
/**
 * エンディングの部品。文字を減らし、絵と動きで「この夏に何が起きたか」を伝える。
 * 文字はつねに併記する（絵だけに意味を持たせない）。動きを減らす設定では、最後の状態をすぐに見せる。
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { CONTENT } from '@/content';
import { renderText } from '@/engine/text';
import type { WorldState } from '@/engine/types';
import type { Role } from '@/schemas/content';
import { useSettings } from '@/stores/settings';
import { ROLE_HEX } from '@/visual/entries';
import { Face, lookForRole, type Look } from '@/visual/Figure';
import { HopePlant } from '@/visual/Widgets';

function useReducedMotion() {
  const reduce = useSettings((s) => s.reduceMotion);
  const [prefers, setPrefers] = useState(false);
  useEffect(() => {
    setPrefers(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  }, []);
  return reduce || prefers;
}

/** 画面に入ったときに一度だけ true になる。 */
function useInView<T extends Element>() {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, inView] as const;
}

/** スクロールして画面に入ったら、下からふわっと出す。 */
export function Reveal({ children, delay = 0, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  const [ref, inView] = useInView<HTMLDivElement>();
  return (
    <div ref={ref} className={`reveal ${inView ? 'in' : ''} ${className}`} style={{ transitionDelay: `${delay}s` }}>
      {children}
    </div>
  );
}

/** 0 から数え上げる数字（画面に入ったときに始まる）。 */
export function CountFromZero({ value }: { value: number }) {
  const reduce = useReducedMotion();
  const [ref, inView] = useInView<HTMLSpanElement>();
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!inView) return;
    if (reduce || value === 0) {
      setShown(value);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 900);
      setShown(Math.round(value * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [inView, value, reduce]);
  return (
    <span ref={ref} aria-hidden="true">
      {(inView ? shown : 0).toLocaleString('ja-JP')}
    </span>
  );
}

/**
 * 夏の終わりの結びの文を、ノベルゲームの字幕のように一段落ずつ見せる。
 * タップ（またはボタン）で次へ。最後まで読むと、全文を見返せる。
 */
export function Subtitles({ text, color }: { text: string; color: string }) {
  const paras = text.split('\n\n').filter(Boolean);
  const [i, setI] = useState(0);
  const done = i >= paras.length - 1;
  return (
    <div className="relative -mt-10 mx-3 rounded-xl bg-ink/90 px-5 pb-4 pt-4 text-white shadow-lg sm:mx-8" style={{ borderTop: `4px solid ${color}` }}>
      <p key={i} className="sub-in min-h-[3.5em] font-serif text-lg leading-relaxed sm:text-xl" aria-live="polite">
        {paras[i]}
      </p>
      <div className="mt-2 flex items-center gap-3">
        <span className="flex gap-1.5" aria-label={`${paras.length}段落中${i + 1}段落目`}>
          {paras.map((_, k) => (
            <span key={k} className="h-1.5 w-5 rounded-full" style={{ background: k <= i ? color : '#ffffff40' }} />
          ))}
        </span>
        <span className="ml-auto flex gap-2">
          {i > 0 && (
            <button className="rounded px-2 py-1 text-sm text-white/70 hover:text-white" onClick={() => setI(i - 1)}>
              ◀ もどる
            </button>
          )}
          {!done && (
            <button className="rounded bg-white px-4 py-1 text-sm font-bold text-ink" onClick={() => setI(i + 1)}>
              つぎへ ▶
            </button>
          )}
        </span>
      </div>
      {/* 読み上げ・全文で読みたい人のために、全文も用意する */}
      <details className="mt-2 text-sm text-white/70">
        <summary className="cursor-pointer">全文を読む</summary>
        <div className="mt-2 space-y-2 text-white">
          {paras.map((p, k) => (
            <p key={k}>{p}</p>
          ))}
        </div>
      </details>
    </div>
  );
}

const PLANT_WORD: Record<string, string> = {
  forming: 'たねのまま',
  formed: '芽が出た',
  held: 'つぼみのまま',
  realized: '花が咲いた',
  continuing: '咲きつづけている',
  changed: 'べつの花が咲いた',
  withdrawn: 'いまはお休み中',
};

/** 希望のゆくえ: 大きな植物と、ひとことで。 */
export function HopeCard({ status, line }: { status: string | undefined; line: string }) {
  return (
    <div className="flex h-full flex-col items-center rounded-2xl bg-white p-5 text-center">
      <h2 className="font-serif text-lg font-bold">希望のゆくえ</h2>
      <div className="my-1">
        <HopePlant status={status} size={150} />
      </div>
      <p className="font-serif text-2xl font-bold">{PLANT_WORD[status ?? 'forming'] ?? ''}</p>
      <p className="mt-1 text-sm text-muted">{line}</p>
    </div>
  );
}

type Stat = { label: string; value: number; unit: string; icon: ReactNode };

/** この夏の数字: 大きな数字を数え上げる。点数ではなく、起きたことの数。 */
export function StatsCard({ state, days }: { state: WorldState; days: number }) {
  const me = state.playerId;
  const color = ROLE_HEX[state.role];
  const told = state.voiceRecords.filter((v) => v.by === me && v.to !== null);
  const stats: Stat[] = [
    { label: '出来事のあった日', value: days, unit: '日', icon: <CalIcon color={color} /> },
    { label: '気持ちや考えを伝えた', value: told.length, unit: '回', icon: <BubbleIcon color={color} /> },
    { label: 'そのうち、相手に届いた', value: told.filter((v) => v.received).length, unit: '回', icon: <ReachIcon color={color} /> },
  ];
  if (state.role !== 'child') {
    stats.push({
      label: 'ハルの話を考えて決めた',
      value: state.decisions.filter((d) => d.by === me && d.considered).length,
      unit: '回',
      icon: <EarIcon color={color} />,
    });
  }
  return (
    <div className="flex h-full flex-col rounded-2xl bg-white p-5">
      <h2 className="text-center font-serif text-lg font-bold">この夏の数字</h2>
      <ul className={`mt-3 grid flex-1 gap-3 ${stats.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {stats.map((s) => (
          <li key={s.label} className="flex flex-col items-center justify-center rounded-xl bg-paper p-3 text-center">
            {s.icon}
            <p className="mt-1 font-serif text-3xl font-bold" style={{ color }}>
              <CountFromZero value={s.value} />
              <span className="sr-only">{s.value}</span>
              <span className="ml-0.5 text-base">{s.unit}</span>
            </p>
            <p className="text-[11px] leading-tight text-muted">{s.label}</p>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-center text-xs text-muted">数は点数ではありません。</p>
    </div>
  );
}

/** つながり: 顔と、自分から見た近さ（ハート）、ハルの希望を知っていたか。 */
export function PeopleRow({ state, relations, knewHope }: { state: WorldState; relations: { name: string; level: number }[]; knewHope: string[] }) {
  const people = relations
    .map((r) => {
      const p = Object.values(state.people).find((x) => renderText(x.name, state, CONTENT) === r.name);
      return p ? { id: p.id, name: r.name, level: r.level, role: p.role as Role } : null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);
  const color = ROLE_HEX[state.role];
  const mio = state.flags.includes('mio_close');
  return (
    <section aria-labelledby="people-h" className="rounded-2xl bg-white p-5">
      <h2 id="people-h" className="text-center font-serif text-lg font-bold">
        この夏の、まわりの人
      </h2>
      <ul className="mt-4 flex flex-wrap justify-center gap-3 sm:gap-6">
        {people.map((p, i) => (
          <li key={p.id} className="flex w-24 flex-col items-center text-center sm:w-32">
            <PersonFace look={lookForRole(p.role, p.name)} delay={i * 0.15} />
            <p className="mt-1 font-bold">{p.name}</p>
            <Hearts level={p.level} color={color} delay={0.3 + i * 0.15} />
            {knewHope.includes(p.id) && (
              <span className="stamp mt-1 whitespace-nowrap rounded-full border-2 px-2 text-[11px] font-bold" style={{ borderColor: ROLE_HEX.child, color: ROLE_HEX.child, animationDelay: `${0.8 + i * 0.2}s` }}>
                希望を知っていた
              </span>
            )}
          </li>
        ))}
        {mio && state.role === 'child' && (
          <li className="flex w-24 flex-col items-center text-center sm:w-32">
            <PersonFace look="friend" delay={people.length * 0.15} />
            <p className="mt-1 font-bold">ミオ</p>
            <p className="text-xs text-muted">夏のあいだに、仲よくなった</p>
          </li>
        )}
      </ul>
      {knewHope.length === 0 && <p className="mt-3 text-center text-sm text-muted">ハルの希望を知る大人は、最後までいなかった。</p>}
    </section>
  );
}

function PersonFace({ look, delay }: { look: Look; delay: number }) {
  return (
    <div className="rise" style={{ animationDelay: `${delay}s` }}>
      <Face look={look} className="h-16 w-16 border-2 border-line sm:h-20 sm:w-20" />
    </div>
  );
}

const TRUST_WORD = ['', 'まだ遠い', '少し話しにくい', 'ふつう', '話しやすい', 'とても話しやすい'];

function Hearts({ level, color, delay }: { level: number; color: string; delay: number }) {
  return (
    <div className="mt-1" role="img" aria-label={`近さ ${level} / 5（${TRUST_WORD[level] ?? ''}）`}>
      <svg viewBox="0 0 100 20" className="h-5 w-24" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((k) => (
          <path
            key={k}
            className={k < level ? 'heart-pop' : ''}
            style={{ animationDelay: `${delay + k * 0.12}s` }}
            d={`M${10 + k * 20},17 l-7,-7 a4,4 0 0 1 7,-5 a4,4 0 0 1 7,5 z`}
            fill={k < level ? color : '#e9e3d8'}
          />
        ))}
      </svg>
      <p className="text-xs text-muted">{TRUST_WORD[level] ?? ''}</p>
    </div>
  );
}

/** テーマ（その後の一場面）: 絵と題名と最初の一段落。続きと「考えてみよう」は開いて読む。 */
export function ThemeCard({ id, title, text, reflection, color }: { id: string; title: string; text: string; reflection: string; color: string }) {
  const [first, ...rest] = text.split('\n\n');
  return (
    <article className="overflow-hidden rounded-2xl bg-white">
      <div className="flex items-start gap-3 p-4 sm:items-center sm:gap-4 sm:p-5">
        <div className="grid h-14 w-14 shrink-0 place-items-center rounded-full sm:h-20 sm:w-20" style={{ background: `${color}1f` }}>
          <ThemeIcon id={id} color={color} />
        </div>
        <div className="min-w-0">
          <h3 className="font-serif text-xl font-bold sm:text-2xl">{title}</h3>
          <p className="mt-1">{first}</p>
        </div>
      </div>
      {rest.length > 0 && (
        <details className="group border-t border-line px-5 py-3">
          <summary className="cursor-pointer text-sm font-bold" style={{ color }}>
            つづきを読む
          </summary>
          <div className="prose-story mt-2">
            {rest.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </details>
      )}
      <div className="flex items-start gap-3 bg-paper px-5 py-3 text-sm">
        <BulbIcon />
        <p>
          <span className="font-bold">考えてみよう　</span>
          {reflection}
        </p>
      </div>
    </article>
  );
}

/* ---- 小さな絵（すべて飾り。意味は隣の文字で伝える） ---- */

function BulbIcon() {
  return (
    <svg viewBox="0 0 20 24" className="h-6 w-5 shrink-0" aria-hidden="true">
      <path d="M10,2 a7,7 0 0 1 4,12.7 v2.3 h-8 v-2.3 a7,7 0 0 1 4,-12.7 z" fill="#f6d36b" stroke="#c9a03a" />
      <rect x={6.5} y={18} width={7} height={2.4} rx={1} fill="#b9ad98" />
      <rect x={7.5} y={21} width={5} height={2} rx={1} fill="#b9ad98" />
    </svg>
  );
}

function CalIcon({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 28 28" className="h-8 w-8" aria-hidden="true">
      <rect x={3} y={5} width={22} height={20} rx={3} fill="#fff" stroke={color} strokeWidth={2} />
      <rect x={3} y={5} width={22} height={6} rx={3} fill={color} />
      {[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => <rect key={`${r}${c}`} x={6 + c * 4.5} y={13.5 + r * 3.6} width={3} height={2.4} rx={0.6} fill={(r + c) % 3 === 0 ? color : '#e6e0d5'} />))}
    </svg>
  );
}

function BubbleIcon({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 28 28" className="h-8 w-8" aria-hidden="true">
      <path d="M4,5 h20 a3,3 0 0 1 3,3 v10 a3,3 0 0 1 -3,3 h-12 l-5,5 v-5 h-3 a3,3 0 0 1 -3,-3 v-10 a3,3 0 0 1 3,-3 z" fill="#fff" stroke={color} strokeWidth={2} />
      {[9, 14, 19].map((x) => (
        <circle key={x} cx={x} cy={13} r={1.6} fill={color} />
      ))}
    </svg>
  );
}

function ReachIcon({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 28 28" className="h-8 w-8" aria-hidden="true">
      <path d="M4,20 q10,-18 20,-6" fill="none" stroke={color} strokeWidth={2} strokeDasharray="3 2" />
      <circle cx={24} cy={14} r={3.5} fill={color} />
      <path d="M22.2,14 l1.3,1.4 l2.4,-2.6" stroke="#fff" strokeWidth={1.3} fill="none" />
    </svg>
  );
}

function EarIcon({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 28 28" className="h-8 w-8" aria-hidden="true">
      <path d="M9,22 q-1,-5 -3,-8 a8,8 0 1 1 15,-3 q0,4 -4,6 q-2,1 -2,4 a3,3 0 0 1 -6,1" fill="#fff" stroke={color} strokeWidth={2} />
      <path d="M12,12 a3,3 0 1 1 5,2" fill="none" stroke={color} strokeWidth={1.6} />
    </svg>
  );
}

/** テーマごとの絵。題名の意味を、形でひとめでわかるようにする。 */
function ThemeIcon({ id, color }: { id: string; color: string }) {
  const c = color;
  const common = { viewBox: '0 0 48 48', className: 'h-9 w-9 sm:h-12 sm:w-12', 'aria-hidden': true } as const;
  const bubble = (fill = '#fff', stroke = c, dash?: string) => (
    <path d="M8,8 h32 a4,4 0 0 1 4,4 v16 a4,4 0 0 1 -4,4 h-18 l-8,8 v-8 h-6 a4,4 0 0 1 -4,-4 v-16 a4,4 0 0 1 4,-4 z" fill={fill} stroke={stroke} strokeWidth={2.5} strokeDasharray={dash} />
  );
  switch (id) {
    case 'unspoken':
      return (
        <svg {...common}>
          {bubble('#fff', '#b9ad98', '4 3')}
          {[16, 24, 32].map((x) => (
            <circle key={x} cx={x} cy={20} r={2.2} fill="#b9ad98" />
          ))}
        </svg>
      );
    case 'unheard':
      return (
        <svg {...common}>
          {bubble()}
          <path d="M24,9 l-3,8 l5,4 l-4,10" fill="none" stroke={c} strokeWidth={2.5} />
        </svg>
      );
    case 'someone_decided':
    case 'decided_elsewhere':
      return (
        <svg {...common}>
          {bubble('#fff', '#8a7bb0')}
          <path d="M14,20 h18 m-5,-5 l5,5 l-5,5" fill="none" stroke="#8a7bb0" strokeWidth={2.5} strokeLinecap="round" />
          {id === 'decided_elsewhere' && <rect x={34} y={4} width={10} height={36} rx={2} fill="#d8cfe6" />}
        </svg>
      );
    case 'promised':
      return (
        <svg {...common}>
          <circle cx={24} cy={24} r={17} fill="#fff" stroke={c} strokeWidth={2.5} />
          <path d="M24,13 v11 l7,5" fill="none" stroke={c} strokeWidth={2.5} strokeLinecap="round" />
        </svg>
      );
    case 'interrupted':
    case 'still_on_the_way':
      return (
        <svg {...common}>
          <path d="M6,36 q10,-20 20,-12 t16,-14" fill="none" stroke={c} strokeWidth={3} strokeLinecap="round" strokeDasharray={id === 'interrupted' ? '6 10' : '1 6'} />
          <circle cx={6} cy={36} r={3.5} fill={c} />
          {id === 'still_on_the_way' && <path d="M38,6 l6,4 l-6,4 z M38,6 v16" fill={c} stroke={c} strokeWidth={1.5} />}
        </svg>
      );
    case 'heard_but':
      return (
        <svg {...common}>
          {bubble()}
          <path d="M16,20 l5,5 l11,-11" fill="none" stroke={c} strokeWidth={3} strokeLinecap="round" />
        </svg>
      );
    case 'together':
      return (
        <svg {...common}>
          <circle cx={15} cy={16} r={6} fill={c} />
          <circle cx={33} cy={16} r={6} fill="#4a5bb0" />
          <path d="M6,40 q9,-14 18,-4 q9,-10 18,4" fill="none" stroke={c} strokeWidth={3} strokeLinecap="round" />
        </svg>
      );
    case 'small_dream':
    case 'chosen_future':
      return (
        <svg {...common}>
          <path d="M24,5 l5.5,11.5 l12.5,1.8 l-9,8.8 l2.1,12.4 l-11.1,-5.9 l-11.1,5.9 l2.1,-12.4 l-9,-8.8 l12.5,-1.8 z" fill="#f6d36b" stroke="#c9a03a" strokeWidth={2} className="sparkle" />
          {id === 'chosen_future' && <circle cx={24} cy={24} r={4} fill={c} />}
        </svg>
      );
    case 'alternative':
      return (
        <svg {...common}>
          <path d="M34,6 l8,8 l-18,18 l-8,-8 z" fill="#f2c48d" stroke="#b07a40" strokeWidth={2} />
          <path d="M16,24 l8,8 q-4,8 -14,8 q2,-10 6,-16 z" fill={c} />
        </svg>
      );
    case 'changed':
      return (
        <svg {...common}>
          <ellipse cx={24} cy={30} rx={16} ry={8} fill="#fff" stroke={c} strokeWidth={2.5} />
          <path d="M8,30 v6 q16,10 32,0 v-6" fill="none" stroke={c} strokeWidth={2.5} />
          <path d="M14,8 l8,16 M36,8 l-8,16" stroke="#7a5a3a" strokeWidth={2.5} strokeLinecap="round" />
        </svg>
      );
    case 'next_children':
      return (
        <svg {...common}>
          {[12, 24, 36].map((x, i) => (
            <g key={x}>
              <path d={`M${x},40 v-${10 + i * 4}`} stroke="#5b9460" strokeWidth={2.5} />
              <ellipse cx={x - 4} cy={36 - i * 4} rx={4} ry={2} fill="#79b07a" transform={`rotate(-25 ${x - 4} ${36 - i * 4})`} />
              <ellipse cx={x + 4} cy={33 - i * 4} rx={4} ry={2} fill="#6aa06a" transform={`rotate(25 ${x + 4} ${33 - i * 4})`} />
            </g>
          ))}
          <path d="M4,41 h40" stroke="#9c7552" strokeWidth={3} strokeLinecap="round" />
        </svg>
      );
    default:
      return <svg {...common}>{bubble()}</svg>;
  }
}
