'use client';
/**
 * 場面の絵。背景・人物・声の動きを重ねる。表示専用で、ゲームの判定には関わらない。
 * 声の動きは「その視点で知りえたもの」だけを渡すこと（呼び出し側で voicesVisibleTo を使う）。
 */
import type { CompiledContent, Place, Role, Stage as StageDef } from '@/schemas/content';
import { renderText } from '@/engine/text';
import type { DecisionRecord, VoiceRecord, WorldState } from '@/engine/types';
import { Figure, lookForCaregiverName, type Look } from './Figure';
import { Backdrop, FLOOR, H, W, type Weather } from './Places';

export const PLACE_LABEL: Record<Place, string> = {
  home_kitchen: '家の台所',
  home_living: '家の居間',
  child_room: '子ども部屋',
  library: '図書館',
  hidamari: '地域の子どもの居場所',
  hidamari_office: '居場所の事務室',
  city_office: '役所の窓口（架空）',
  workplace: '職場',
  studio: '教室',
  riverside: '川べり',
  calendar: '壁のカレンダー',
  classroom: '学校の教室',
  festival: 'お祭り',
  stage: '舞台',
  assembly: '議場',
  field: 'グラウンド',
  plaza: '広場',
};

/** 作品ごとの呼び名があればそれを使う。 */
export function placeLabel(content: CompiledContent, place: Place): string {
  return content.scenario.work.place_labels[place] ?? PLACE_LABEL[place];
}

/** 場所ごとの立ち位置（cast の順に使う）。家具と重ならない位置にしてある。 */
const SLOTS: Record<Place, number[]> = {
  home_kitchen: [100, 236, 70],
  home_living: [158, 238, 276],
  child_room: [112, 170],
  library: [112, 214],
  hidamari: [94, 240, 64],
  hidamari_office: [118, 90],
  city_office: [126, 94],
  workplace: [110, 70],
  studio: [160, 120],
  riverside: [140, 176, 104],
  calendar: [],
  classroom: [104, 200, 280],
  festival: [110, 150, 70],
  stage: [160, 120, 200],
  assembly: [128, 196, 96],
  field: [120, 180, 90],
  plaza: [130, 170, 90],
};

/** 脇役の立ち位置。主要人物と重ならない位置。 */
const EXTRA_SLOTS: Record<Place, number[]> = {
  home_kitchen: [270],
  home_living: [200],
  child_room: [200],
  library: [160, 260],
  hidamari: [180, 266, 40],
  hidamari_office: [200],
  city_office: [60],
  workplace: [190, 250],
  studio: [80, 230, 270],
  riverside: [200, 60],
  calendar: [],
  classroom: [150, 248, 40],
  festival: [180, 40, 290],
  stage: [60, 260, 230],
  assembly: [60, 260, 240],
  field: [230, 60],
  plaza: [190, 50, 280],
};

const EXTRA_LOOK: Record<StageDef['extras'][number], Look> = { friend: 'friend', kids: 'kid', teacher: 'teacher', coworker: 'coworker' };
const EXTRA_LABEL: Record<StageDef['extras'][number], string> = { friend: '友だち', kids: 'ほかの子', teacher: '先生', coworker: '同僚' };

function extraLabel(content: CompiledContent, e: StageDef['extras'][number]): string {
  const friend = content.scenario.work.friend;
  return e === 'friend' && friend ? `友だちの${friend.name}` : EXTRA_LABEL[e];
}

/** 外の場面。夜の暗さは景色の空で表すので、上から暗くしない。 */
const OUTDOOR = new Set<Place>(['riverside', 'field', 'plaza', 'stage', 'festival']);

export type StageInfo = { stage: StageDef; day: number };

export function monthDate(content: CompiledContent, day: number) {
  const d = new Date(Date.UTC(2025, content.scenario.start_month - 1, content.scenario.start_day) + day * 86400000);
  return { month: d.getUTCMonth() + 1, date: d.getUTCDate() };
}

/** 作品の雨の月（日本は6月の梅雨）は雨の日が多い。雪の季節の作品では雪になる。日付から決まる（毎回同じ）。 */
export function weatherOf(month: number, date: number, rainyMonths: readonly number[] = [6], snowy = false): Weather {
  if (!rainyMonths.includes(month) || date % 4 === 0) return 'clear';
  return snowy ? 'snow' : 'rain';
}

/** その人物がその場で知りえた声だけを返す（自分が出した声と、自分に届いた声）。 */
export function voicesVisibleTo(state: WorldState, me: string, event: string, day: number): VoiceRecord[] {
  return state.voiceRecords.filter((v) => v.event === event && v.day === day && (v.by === me || (v.to === me && v.received)));
}

/** その人物が知りえた決定だけを返す（自分の決定と、理由やひとことが伝えられた自分の希望への決定）。 */
export function decisionsVisibleTo(state: WorldState, me: string, event: string, day: number): DecisionRecord[] {
  return state.decisions.filter((d) => {
    if (d.event !== event || d.day !== day) return false;
    if (d.by === me) return true;
    const owner = state.aspirations.find((a) => a.id === d.aspiration)?.owner;
    return owner === me && d.feedback !== 'none';
  });
}

/** 決定の様子（せりふではなく、何が起きたかの短い説明）。 */
export function decisionLabel(d: DecisionRecord): { text: string; tone: 'warm' | 'calm' | 'wait' | 'cold' | 'shift' } {
  switch (d.outcome) {
    case 'accepted':
      return { text: '受け止めた', tone: 'warm' };
    case 'pending':
      return d.considered ? { text: '話を聞いた', tone: 'calm' } : { text: '保留', tone: 'wait' };
    case 'deferred':
      return { text: '先送り', tone: 'wait' };
    case 'rewritten':
      return { text: '別の希望に書き換えた', tone: 'shift' };
    case 'rejected':
      return d.considered && d.feedback === 'explained' ? { text: '理由を説明して断った', tone: 'calm' } : { text: '聞き入れなかった', tone: 'cold' };
  }
}

const TONE: Record<ReturnType<typeof decisionLabel>['tone'], { bg: string; fg: string; cls: string }> = {
  warm: { bg: '#e3f1dc', fg: '#2f6b3a', cls: 'bubble-pop' },
  calm: { bg: '#e2eef3', fg: '#2f5f73', cls: 'bubble-pop' },
  wait: { bg: '#f6ecd2', fg: '#7a5a1c', cls: 'bubble-pop' },
  cold: { bg: '#e9e7e4', fg: '#55514c', cls: 'shake-in' },
  shift: { bg: '#ece5f4', fg: '#5a4580', cls: 'shake-in' },
};

function lookOf(content: CompiledContent, state: WorldState, personId: string): Look {
  const p = state.people[personId];
  if (!p) return 'guardian';
  if (p.role === 'child') return 'child';
  if (p.role === 'supporter') return 'supporter';
  return lookForCaregiverName(renderText(p.name, state, content));
}

export function SceneStage({
  content,
  state,
  info,
  viewer,
  voices = [],
  decisions = [],
  size = 'large',
}: {
  content: CompiledContent;
  state: WorldState;
  info: StageInfo;
  viewer: Role;
  voices?: VoiceRecord[];
  decisions?: DecisionRecord[];
  size?: 'large' | 'small';
}) {
  const { stage, day } = info;
  const { month, date } = monthDate(content, day);
  const weather = weatherOf(month, date, content.scenario.work.rainy_months, content.scenario.work.look === 'snow');
  const slots = SLOTS[stage.place];
  const cast = stage.cast.filter((id) => state.people[id]).slice(0, slots.length);
  const posOf = new Map(cast.map((id, i) => [id, slots[i]!]));
  const me = state.playerId;
  const extras = stage.extras.slice(0, EXTRA_SLOTS[stage.place].length);
  const names = [...cast.map((id) => renderText(state.people[id]!.name, state, content)), ...extras.map((e) => extraLabel(content, e))];
  const label = `${placeLabel(content, stage.place)}${weather !== 'clear' && stage.place !== 'calendar' ? (weather === 'snow' ? '（雪）' : '（雨）') : ''}。${
    names.length > 0 ? `いる人：${names.join('、')}` : ''
  }`;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className={`block w-full ${size === 'large' ? 'rounded-lg' : 'rounded'} bg-paper`}
      role="img"
      aria-label={label}
      data-viewer={viewer}
    >
      <Backdrop
        place={stage.place}
        time={stage.time}
        weather={weather}
        month={month}
        date={date}
        work={{
          sign: content.scenario.work.words['place'],
          subject: content.scenario.work.words['subject'],
          label: placeLabel(content, stage.place),
          scenery: content.scenario.work.scenery,
          motif: content.scenario.work.motif,
          look: content.scenario.work.look,
        }}
      />
      {stage.time === 'night' && !OUTDOOR.has(stage.place) && <rect x={0} y={0} width={W} height={H} fill="#1f2748" opacity={0.18} pointerEvents="none" />}
      {extras.map((e, i) => {
        const x = EXTRA_SLOTS[stage.place][i]!;
        return (
          <g key={`x-${e}-${i}`} className="fig-enter" style={{ animationDelay: `${0.2 + 0.1 * i}s` }}>
            <Figure look={EXTRA_LOOK[e]} x={x} y={FLOOR + (e === 'kids' ? 0 : 4)} facing={x < 160 ? 1 : -1} delay={1 + i * 0.5} />
          </g>
        );
      })}
      {cast.map((id, i) => {
        const x = posOf.get(id)!;
        const look = lookOf(content, state, id);
        const down = look === 'child' && stage.place === 'child_room' && stage.time === 'night';
        return (
          <g key={id} className="fig-enter" style={{ animationDelay: `${0.12 * i}s` }}>
            <Figure look={look} x={x} y={FLOOR + 4} facing={x < 160 ? 1 : -1} isPlayer={id === me && size === 'large'} delay={i * 0.6} down={down} />
          </g>
        );
      })}
      {voices.map((v, i) => (
        <VoiceMark key={v.seq} v={v} from={posOf.get(v.by)} to={v.to ? posOf.get(v.to) : undefined} index={i} lookBy={lookOf(content, state, v.by)} />
      ))}
      {decisions.map((d, i) => {
        const x = posOf.get(d.by);
        if (x === undefined) return null;
        const { text, tone } = decisionLabel(d);
        const t = TONE[tone];
        const w = text.length * 7 + 10;
        const y = FLOOR + 4 - 104;
        const cx = Math.max(w / 2 + 2, Math.min(W - w / 2 - 2, x));
        return (
          <g key={d.seq} className={t.cls} style={{ animationDelay: `${2 + (voices.length + i) * 0.4}s`, transformOrigin: `${cx}px ${y}px` }}>
            <rect x={cx - w / 2} y={y - 8} width={w} height={14} rx={7} fill={t.bg} stroke={t.fg} strokeWidth={0.6} />
            <text x={cx} y={y + 2} textAnchor="middle" fontSize={7} fontWeight={700} fill={t.fg}>
              {text}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/**
 * 声の動き。届いた声は相手の頭上まで線が伸びて「！」が灯る。届かなかった声は途中で消える。
 * 声にしなかった気持ちは、本人の頭上の「…」の吹き出しのまま残る。
 */
function VoiceMark({ v, from, to, index, lookBy }: { v: VoiceRecord; from?: number; to?: number; index: number; lookBy: Look }) {
  if (from === undefined) return null;
  const headY = FLOOR + 4 - (lookBy === 'child' ? 64 : 76);
  const delay = { animationDelay: `${0.5 + index * 0.4}s` };
  if (v.method === 'none' || v.to === null) {
    return (
      <g className="bubble-pop" style={{ ...delay, transformOrigin: `${from + 12}px ${headY}px` }}>
        <circle cx={from + 7} cy={headY + 2} r={1.6} fill="#fff" stroke="#9aa" strokeWidth={0.6} />
        <circle cx={from + 11} cy={headY - 3} r={2.4} fill="#fff" stroke="#9aa" strokeWidth={0.6} />
        <rect x={from + 10} y={headY - 18} width={26} height={13} rx={6.5} fill="#fff" stroke="#9aa" strokeWidth={0.6} />
        <text x={from + 23} y={headY - 9} textAnchor="middle" fontSize={8} fill="#778">
          …
        </text>
      </g>
    );
  }
  if (to === undefined) {
    // 相手がこの場にいない（電話・書き置きなど）: 本人の吹き出しだけ
    return (
      <g className="bubble-pop" style={{ ...delay, transformOrigin: `${from}px ${headY}px` }}>
        <SpeechBubble x={from + 6} y={headY - 14} written={v.method === 'written'} />
      </g>
    );
  }
  const midX = (from + to) / 2;
  const toHead = FLOOR + 4 - 76;
  const d = `M${from},${headY - 4} Q${midX},${Math.min(headY, toHead) - 34} ${to},${toHead - 4}`;
  return (
    <g>
      <g className="bubble-pop" style={{ animationDelay: `${0.3 + index * 0.4}s`, transformOrigin: `${from}px ${headY}px` }}>
        <SpeechBubble x={from - 13} y={headY - 18} written={v.method === 'written'} />
      </g>
      <path
        d={d}
        pathLength={1}
        fill="none"
        stroke={v.received ? '#d9734e' : '#9aa3ad'}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeDasharray={v.method === 'written' ? '0.02 0.02' : '1'}
        className={v.received ? 'voice-reach' : 'voice-lost'}
        style={delay}
      />
      {v.received ? (
        <g className="bubble-pop" style={{ animationDelay: `${1.6 + index * 0.4}s`, transformOrigin: `${to}px ${toHead - 10}px` }}>
          <circle cx={to} cy={toHead - 12} r={6} fill="#fff4d6" stroke="#e9b949" />
          <text x={to} y={toHead - 9} textAnchor="middle" fontSize={8} fontWeight={700} fill="#b4532a">
            !
          </text>
        </g>
      ) : (
        <text x={midX} y={Math.min(headY, toHead) - 14} textAnchor="middle" fontSize={8} fill="#9aa3ad" className="fade-late" style={{ animationDelay: `${1.6 + index * 0.4}s` }}>
          ?
        </text>
      )}
    </g>
  );
}

function SpeechBubble({ x, y, written }: { x: number; y: number; written: boolean }) {
  if (written) {
    return (
      <g>
        <rect x={x} y={y} width={18} height={13} rx={1} fill="#fff" stroke="#c9b48a" />
        <path d={`M${x + 3},${y + 4} h12 M${x + 3},${y + 7} h12 M${x + 3},${y + 10} h8`} stroke="#c9b48a" strokeWidth={0.7} />
      </g>
    );
  }
  return (
    <g>
      <rect x={x} y={y} width={26} height={13} rx={6.5} fill="#fff" stroke="#d9734e" strokeWidth={0.8} />
      <path d={`M${x + 8},${y + 13} l2,4 l3,-4`} fill="#fff" stroke="#d9734e" strokeWidth={0.8} />
      {[0, 1, 2].map((i) => (
        <circle key={i} className="dot-bounce" style={{ animationDelay: `${i * 0.15}s` }} cx={x + 8 + i * 5} cy={y + 6.5} r={1.3} fill="#d9734e" />
      ))}
    </g>
  );
}
