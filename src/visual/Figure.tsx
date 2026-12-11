/**
 * 人物の絵（オリジナルの平面イラスト）。足元を原点 (0,0) とし、上が負の y。
 * 見た目は、画面上で誰にでも見えている情報（役割・呼び名）だけから決める。隠しパラメータは使わない。
 */
export type Look = 'child' | 'mother' | 'father' | 'grandmother' | 'guardian' | 'supporter' | 'friend' | 'kid' | 'teacher' | 'coworker';

const SKIN = '#f2d0b0';
const SHIRT: Record<Look, string> = {
  child: '#d9734e',
  mother: '#2f8a83',
  father: '#2f8a83',
  grandmother: '#3f8f7a',
  guardian: '#2f8a83',
  supporter: '#4a5bb0',
  friend: '#e9b949',
  kid: '#8fae7a',
  teacher: '#8a6f5a',
  coworker: '#7a8aa0',
};
const PANTS: Record<Look, string> = {
  child: '#3b4660',
  mother: '#4b4a5a',
  father: '#38404f',
  grandmother: '#6b5d55',
  guardian: '#45495a',
  supporter: '#3a3f55',
  friend: '#3b4660',
  kid: '#4a4a55',
  teacher: '#4b4a5a',
  coworker: '#45495a',
};
const HAIR: Record<Look, string> = {
  child: '#2b2320',
  mother: '#3a2a22',
  father: '#2a2522',
  grandmother: '#c9c4bd',
  guardian: '#33282a',
  supporter: '#4a3528',
  friend: '#5a3a28',
  kid: '#2b2320',
  teacher: '#3a3330',
  coworker: '#3a2f2a',
};

export type FigureProps = {
  look: Look;
  x: number;
  y: number;
  /** 向き。1 = 右向き、-1 = 左向き（顔の向きだけ少し変わる） */
  facing?: 1 | -1;
  isPlayer?: boolean;
  /** アニメーションの開始をずらす（複数人が同時に揺れないように） */
  delay?: number;
  label?: string;
  /** 落ち込んでいる・考えこんでいるとき（うつむく） */
  down?: boolean;
};

export function Figure({ look, x, y, facing = 1, isPlayer, delay = 0, label, down }: FigureProps) {
  const isChild = look === 'child' || look === 'friend' || look === 'kid';
  const s = isChild ? 0.84 : 1;
  const style = { animationDelay: `${delay}s` };
  return (
    <g transform={`translate(${x} ${y})`} role="img" aria-label={label}>
      {/* 影 */}
      <ellipse cx={0} cy={1} rx={13 * s} ry={2.6} fill="#000" opacity={0.12} />
      <g transform={`scale(${s})`}>
        <g className="fig-breathe" style={style}>
          {/* 脚 */}
          <rect x={-7.5} y={-22} width={6.5} height={22} rx={2.5} fill={PANTS[look]} />
          <rect x={1} y={-22} width={6.5} height={22} rx={2.5} fill={PANTS[look]} />
          <rect x={-8.5} y={-2.5} width={8} height={3} rx={1.5} fill="#2b2b33" />
          <rect x={0.5} y={-2.5} width={8} height={3} rx={1.5} fill="#2b2b33" />
          {/* 腕 */}
          <rect x={-15} y={-44} width={6} height={20} rx={3} fill={SHIRT[look]} />
          <rect x={9} y={-44} width={6} height={20} rx={3} fill={SHIRT[look]} />
          <circle cx={-12} cy={-23} r={3} fill={SKIN} />
          <circle cx={12} cy={-23} r={3} fill={SKIN} />
          {/* 体 */}
          <rect x={-11} y={-47} width={22} height={28} rx={8} fill={SHIRT[look]} />
          {look === 'supporter' && (
            <>
              {/* 名札のストラップ */}
              <path d="M-5,-46 L0,-34 L5,-46" stroke="#e9c46a" strokeWidth={1.4} fill="none" />
              <rect x={-3.5} y={-35} width={7} height={8} rx={1} fill="#fff" stroke="#c9c2b4" strokeWidth={0.6} />
            </>
          )}
          {look === 'grandmother' && <path d="M-11,-30 h22" stroke="#2f6f61" strokeWidth={2} />}
          {/* 頭 */}
          <g transform={down ? 'translate(0 2) rotate(8 0 -52)' : undefined}>
            <Head look={look} facing={facing} delay={delay} />
          </g>
        </g>
      </g>
      {isPlayer && (
        <g className="fig-marker" style={style}>
          <path d={`M-5,${-86 * s} L5,${-86 * s} L0,${-79 * s} Z`} fill="#1f2430" />
          <text x={0} y={-90 * s} textAnchor="middle" fontSize={7.5} fontWeight={700} fill="#1f2430">
            あなた
          </text>
        </g>
      )}
    </g>
  );
}

function Head({ look, facing, delay }: { look: Look; facing: 1 | -1; delay: number }) {
  const ex = facing * 1.2;
  return (
    <g>
      {/* 後ろ髪 */}
      {look === 'mother' && <circle cx={-facing * 10} cy={-56} r={4.5} fill={HAIR.mother} />}
      {look === 'grandmother' && <circle cx={0} cy={-66} r={5} fill={HAIR.grandmother} />}
      {look === 'supporter' && <path d="M-11,-56 q0,10 3,12 h16 q3,-2 3,-12 z" fill={HAIR.supporter} />}
      {look === 'child' && <path d="M-11,-55 q-1,9 2,11 h18 q3,-2 2,-11 z" fill={HAIR.child} />}
      {look === 'friend' && <ellipse cx={facing * 12} cy={-58} rx={3.5} ry={6} fill={HAIR.friend} transform={`rotate(${facing * 20} ${facing * 12} -58)`} />}
      <circle cx={0} cy={-55} r={10.5} fill={SKIN} />
      {/* 前髪 */}
      <path d={hairPath(look)} fill={HAIR[look]} />
      {/* 目（まばたき） */}
      <g className="fig-blink" style={{ animationDelay: `${delay + 1.3}s` }}>
        <ellipse cx={-3.6 + ex} cy={-54} rx={1.15} ry={1.5} fill="#2a2228" />
        <ellipse cx={3.6 + ex} cy={-54} rx={1.15} ry={1.5} fill="#2a2228" />
      </g>
      {look === 'supporter' && (
        <g stroke="#2a2228" strokeWidth={0.7} fill="none">
          <circle cx={-3.6 + ex} cy={-54} r={2.8} />
          <circle cx={3.6 + ex} cy={-54} r={2.8} />
          <path d={`M${-0.8 + ex},-54 h1.6`} />
        </g>
      )}
      {look === 'grandmother' && (
        <path d={`M${-6 + ex},-51 q2,1 3,0 M${3 + ex},-51 q2,1 3,0`} stroke="#c9a58a" strokeWidth={0.5} fill="none" />
      )}
      <circle cx={-6 + ex} cy={-50.5} r={1.8} fill="#ef9a8a" opacity={0.45} />
      <circle cx={6 + ex} cy={-50.5} r={1.8} fill="#ef9a8a" opacity={0.45} />
      <path d={`M${-1.6 + ex},-49.2 q1.6,1.3 3.2,0`} stroke="#8a4a3a" strokeWidth={0.8} fill="none" strokeLinecap="round" />
    </g>
  );
}

function hairPath(look: Look) {
  switch (look) {
    case 'child':
      return 'M-11,-55 a11,11 0 0 1 22,0 v1 q-6,-6 -13,-4 q-4,1 -9,4 z';
    case 'mother':
      return 'M-11,-55 a11,11 0 0 1 22,0 q-8,-7 -22,0 z';
    case 'father':
      return 'M-10.8,-57 a10.8,10.8 0 0 1 21.6,0 q-5,-3 -10.8,-2.5 q-6,0 -10.8,2.5 z';
    case 'grandmother':
      return 'M-11,-56 a11,11 0 0 1 22,0 q-4,-5 -11,-5 q-7,0 -11,5 z';
    case 'supporter':
      return 'M-11,-55 a11,11 0 0 1 22,0 q-3,-5 -9,-5 q-2,3 -13,5 z';
    default:
      return 'M-11,-56 a11,11 0 0 1 22,0 q-11,-6 -22,0 z';
  }
}

/** 呼び名（画面に出ている {caregiver} の表示）から見た目を選ぶ。 */
export function lookForCaregiverName(name: string): Look {
  if (name.includes('お母さん')) return 'mother';
  if (name.includes('お父さん')) return 'father';
  if (name.includes('おばあちゃん')) return 'grandmother';
  return 'guardian';
}

/** 役割と呼び名から見た目を選ぶ（記録の「誰の行動か」用）。 */
export function lookForRole(role: 'child' | 'caregiver' | 'supporter', name: string): Look {
  if (role === 'child') return 'child';
  if (role === 'supporter') return 'supporter';
  return lookForCaregiverName(name);
}

/** 顔だけの小さなアイコン（吹き出しの話し手）。 */
export function Face({ look, className = 'h-10 w-10' }: { look: Look; className?: string }) {
  return (
    <svg
      viewBox={look === 'child' || look === 'friend' || look === 'kid' ? '-13 -65 26 26' : '-15 -76 30 30'}
      className={`shrink-0 rounded-full bg-paper ${className}`}
      aria-hidden="true"
    >
      <Figure look={look} x={0} y={0} />
    </svg>
  );
}
