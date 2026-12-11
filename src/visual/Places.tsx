/**
 * 場面の背景（オリジナルの平面イラスト）。座標は viewBox 0 0 320 150、床の線は y=FLOOR。
 * 動き（雨・湯気・時計・とんぼなど）は CSS のアニメーションで、動きを減らす設定では止まる。
 */
import type { Place, Stage } from '@/schemas/content';

export const W = 320;
export const H = 150;
export const FLOOR = 122;

export type Weather = 'rain' | 'clear';
export type SceneTime = Stage['time'];

export type BackdropProps = { time: SceneTime; weather: Weather; month: number; date: number };

const SKY: Record<SceneTime, [string, string]> = {
  morning: ['#fde9c9', '#cfe6ee'],
  day: ['#a9d8ee', '#e3f3f8'],
  evening: ['#f4a77c', '#f8d9a8'],
  night: ['#1f2748', '#3b4670'],
};

function skyColors(time: SceneTime, weather: Weather): [string, string] {
  if (weather === 'rain' && time !== 'night') return ['#aebdc6', '#d7dfe3'];
  return SKY[time];
}

/** 窓。中の空は時間帯と天気で変わる。 */
function Window({ x, y, w, h, time, weather, id }: { x: number; y: number; w: number; h: number; time: SceneTime; weather: Weather; id: string }) {
  const [top, bottom] = skyColors(time, weather);
  return (
    <g>
      <defs>
        <linearGradient id={`sky-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
        <clipPath id={`win-${id}`}>
          <rect x={x} y={y} width={w} height={h} />
        </clipPath>
      </defs>
      <rect x={x - 3} y={y - 3} width={w + 6} height={h + 6} rx={2} fill="#fff" stroke="#d8cfbf" />
      <rect x={x} y={y} width={w} height={h} fill={`url(#sky-${id})`} />
      <g clipPath={`url(#win-${id})`}>
        {time === 'night' && (
          <>
            <circle cx={x + w * 0.72} cy={y + h * 0.3} r={4} fill="#f6eec8" />
            {[0.2, 0.45, 0.35, 0.85].map((f, i) => (
              <circle key={i} className="twinkle" style={{ animationDelay: `${i * 0.7}s` }} cx={x + w * f} cy={y + h * (0.2 + (i % 2) * 0.35)} r={0.9} fill="#fff" />
            ))}
          </>
        )}
        {time !== 'night' && weather === 'clear' && (
          <g className="cloud-drift">
            <ellipse cx={x + w * 0.3} cy={y + h * 0.35} rx={7} ry={3} fill="#fff" opacity={0.9} />
            <ellipse cx={x + w * 0.36} cy={y + h * 0.3} rx={5} ry={3} fill="#fff" opacity={0.9} />
          </g>
        )}
        {weather === 'rain' && (
          <g className="rain" stroke="#7f95a3" strokeWidth={0.8} strokeLinecap="round">
            {Array.from({ length: Math.ceil(w / 6) }, (_, i) => (
              <line key={i} x1={x + i * 6 + 2} y1={y - 10 + ((i * 7) % 12)} x2={x + i * 6} y2={y - 4 + ((i * 7) % 12)} />
            ))}
            {Array.from({ length: Math.ceil(w / 6) }, (_, i) => (
              <line key={`b${i}`} x1={x + i * 6 + 5} y1={y + h / 2 + ((i * 5) % 10)} x2={x + i * 6 + 3} y2={y + h / 2 + 6 + ((i * 5) % 10)} />
            ))}
          </g>
        )}
      </g>
      <line x1={x + w / 2} y1={y} x2={x + w / 2} y2={y + h} stroke="#fff" strokeWidth={2} />
      <line x1={x} y1={y + h / 2} x2={x + w} y2={y + h / 2} stroke="#fff" strokeWidth={1.5} />
    </g>
  );
}

function Room({ wall, floor, children }: { wall: string; floor: string; children?: React.ReactNode }) {
  return (
    <g>
      <rect x={0} y={0} width={W} height={FLOOR} fill={wall} />
      <rect x={0} y={FLOOR - 4} width={W} height={4} fill="#00000010" />
      <rect x={0} y={FLOOR} width={W} height={H - FLOOR} fill={floor} />
      {Array.from({ length: 8 }, (_, i) => (
        <line key={i} x1={i * 44 + 10} y1={FLOOR} x2={i * 44 - 4} y2={H} stroke="#00000012" />
      ))}
      {children}
    </g>
  );
}

function Lamp({ x, on }: { x: number; on: boolean }) {
  return (
    <g className="lamp-sway" style={{ transformOrigin: `${x}px 0px` }}>
      <line x1={x} y1={0} x2={x} y2={18} stroke="#6b6157" />
      <path d={`M${x - 10},28 L${x - 6},18 h12 L${x + 10},28 z`} fill="#e9b949" />
      {on && <ellipse cx={x} cy={34} rx={22} ry={8} fill="#ffe8a3" opacity={0.25} />}
    </g>
  );
}

function Steam({ x, y }: { x: number; y: number }) {
  return (
    <g stroke="#ffffff" strokeWidth={1.2} fill="none" opacity={0.8} strokeLinecap="round">
      {[0, 1].map((i) => (
        <path key={i} className="steam" style={{ animationDelay: `${i * 0.9}s` }} d={`M${x + i * 5},${y} q-3,-4 0,-8 q3,-4 0,-8`} />
      ))}
    </g>
  );
}

function Clock({ x, y, r = 7, hour = 3 }: { x: number; y: number; r?: number; hour?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="#fff" stroke="#6b6157" strokeWidth={1.2} />
      <line x1={x} y1={y} x2={x + Math.sin((hour / 12) * 2 * Math.PI) * r * 0.5} y2={y - Math.cos((hour / 12) * 2 * Math.PI) * r * 0.5} stroke="#333" strokeWidth={1.2} />
      <line className="clock-hand" style={{ transformOrigin: `${x}px ${y}px` }} x1={x} y1={y} x2={x} y2={y - r * 0.8} stroke="#b4532a" strokeWidth={0.8} />
    </g>
  );
}

function Plant({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <path d={`M${x - 6},${y} h12 l-2,-10 h-8 z`} fill="#c97b52" />
      <g className="leaf-sway" style={{ transformOrigin: `${x}px ${y - 10}px` }}>
        <ellipse cx={x - 5} cy={y - 18} rx={4} ry={8} transform={`rotate(-25 ${x - 5} ${y - 18})`} fill="#6aa06a" />
        <ellipse cx={x + 5} cy={y - 19} rx={4} ry={9} transform={`rotate(25 ${x + 5} ${y - 19})`} fill="#5b9460" />
        <ellipse cx={x} cy={y - 22} rx={3.5} ry={9} fill="#79b07a" />
      </g>
    </g>
  );
}

function Shelf({ x, y, w, rows, seed = 1 }: { x: number; y: number; w: number; rows: number; seed?: number }) {
  const colors = ['#c0574a', '#3f7d8c', '#e0a84a', '#6c8f5a', '#8a6fb0', '#d7865d', '#4f6aa8'];
  const books: React.ReactNode[] = [];
  for (let r = 0; r < rows; r++) {
    let bx = x + 3;
    let i = 0;
    while (bx < x + w - 6) {
      const bw = 3 + ((i * 7 + r * 3 + seed) % 4);
      const bh = 13 + ((i * 5 + r + seed) % 5);
      books.push(<rect key={`${r}-${i}`} x={bx} y={y + r * 20 + (19 - bh)} width={bw} height={bh} fill={colors[(i + r + seed) % colors.length]} />);
      bx += bw + 0.8;
      i++;
    }
  }
  return (
    <g>
      <rect x={x} y={y - 2} width={w} height={rows * 20 + 4} fill="#a97c55" />
      {Array.from({ length: rows }, (_, r) => (
        <rect key={r} x={x + 2} y={y + r * 20} width={w - 4} height={19} fill="#7d5a3c" />
      ))}
      {books}
    </g>
  );
}

function Table({ x, w, h = 18, color = '#b98a5e' }: { x: number; w: number; h?: number; color?: string }) {
  return (
    <g>
      <rect x={x} y={FLOOR - h - 3} width={w} height={5} rx={1.5} fill={color} />
      <rect x={x + 4} y={FLOOR - h + 2} width={3} height={h - 2} fill="#8a6443" />
      <rect x={x + w - 7} y={FLOOR - h + 2} width={3} height={h - 2} fill="#8a6443" />
    </g>
  );
}

/** 講座のポスター（物語の小道具。架空の講座）。 */
function ArtPoster({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect width={26} height={34} fill="#fff7e6" stroke="#d6c7a8" />
      <circle cx={13} cy={12} r={7} fill="#f2a65a" />
      <path d="M3,30 q6,-10 10,-4 q5,-8 10,4 z" fill="#4f8f8a" />
      <rect x={4} y={22} width={18} height={1.6} fill="#b4532a" />
      <rect x={-1} y={-2} width={4} height={4} fill="#d9534f" transform="rotate(20)" />
    </g>
  );
}

export function Backdrop({ place, time, weather, month, date, sign, subject }: { place: Place; sign?: string; subject?: string } & BackdropProps) {
  const id = `${place}-${time}`;
  const lit = time === 'night' || time === 'evening';
  switch (place) {
    case 'home_kitchen':
      return (
        <Room wall="#f3ead8" floor="#c9a27a">
          <Window id={id} x={34} y={26} w={56} h={44} time={time} weather={weather} />
          <rect x={250} y={38} width={46} height={84} rx={4} fill="#e8edf0" stroke="#cdd5da" />
          <line x1={250} y1={70} x2={296} y2={70} stroke="#cdd5da" />
          <rect x={288} y={48} width={2} height={14} fill="#9aa5ad" />
          <Lamp x={168} on={lit} />
          <Table x={118} w={100} />
          <ellipse cx={150} cy={99} rx={8} ry={3} fill="#fff" stroke="#d9cfc0" />
          <ellipse cx={186} cy={99} rx={8} ry={3} fill="#fff" stroke="#d9cfc0" />
          {time === 'morning' && (
            <>
              <Steam x={148} y={95} />
              <Steam x={184} y={95} />
            </>
          )}
          {time === 'night' && (
            <g>
              <rect x={156} y={94} width={22} height={6} fill="#f4efe4" stroke="#cfc4b0" />
              <path d="M160,97 h14" stroke="#9aa" strokeWidth={0.6} />
            </g>
          )}
        </Room>
      );
    case 'home_living':
      return (
        <Room wall="#efe4d3" floor="#b88e66">
          <Window id={id} x={226} y={24} w={60} h={48} time={time} weather={weather} />
          <rect x={30} y={28} width={36} height={26} fill="#fff" stroke="#d8cfbf" />
          <path d="M34,50 l8,-10 l6,6 l6,-9 l8,13 z" fill="#8fb39a" />
          <rect x={36} y={88} width={96} height={20} rx={6} fill="#7d9c8a" />
          <rect x={36} y={78} width={96} height={14} rx={6} fill="#8fb09d" />
          <rect x={30} y={84} width={10} height={26} rx={4} fill="#7d9c8a" />
          <rect x={128} y={84} width={10} height={26} rx={4} fill="#7d9c8a" />
          <Plant x={300} y={FLOOR} />
          <Lamp x={160} on={lit} />
        </Room>
      );
    case 'child_room':
      return (
        <Room wall="#e6e2ef" floor="#b7997a">
          <Window id={id} x={128} y={22} w={50} h={40} time={time} weather={weather} />
          <rect x={222} y={84} width={84} height={26} rx={4} fill="#f3f0f7" />
          <rect x={222} y={92} width={84} height={20} rx={4} fill="#8e9fd0" />
          <rect x={290} y={70} width={16} height={22} rx={3} fill="#f3f0f7" />
          <Table x={24} w={70} h={30} color="#c9a37a" />
          <rect x={40} y={83} width={20} height={4} fill="#fff" stroke="#ccc" />
          <path d="M70,89 l6,-16 h10 l-4,16 z" fill="#e9c46a" opacity={time === 'night' ? 1 : 0.7} />
          {time === 'night' && <ellipse cx={64} cy={90} rx={22} ry={6} fill="#ffe8a3" opacity={0.35} />}
          <ArtPoster x={208} y={26} s={0.9} />
        </Room>
      );
    case 'library':
      return (
        <Room wall="#ebe3d1" floor="#c4a27e">
          <Shelf x={14} y={26} w={86} rows={4} seed={1} />
          <Shelf x={232} y={26} w={76} rows={4} seed={4} />
          <rect x={128} y={30} width={74} height={50} rx={2} fill="#c9a47a" />
          <rect x={131} y={33} width={68} height={44} fill="#d9b98f" />
          <ArtPoster x={136} y={38} />
          <rect x={168} y={40} width={24} height={14} fill="#fff" opacity={0.85} />
          <rect x={170} y={58} width={22} height={14} fill="#e7f0f4" opacity={0.9} />
        </Room>
      );
    case 'hidamari':
      return (
        <Room wall="#f7ecc8" floor="#caa577">
          <g>
            <circle cx={58} cy={34} r={12} fill="#f2b84b" />
            {Array.from({ length: 8 }, (_, i) => (
              <line key={i} className="sun-ray" style={{ animationDelay: `${i * 0.2}s`, transformOrigin: '58px 34px' }} x1={58 + Math.cos((i * Math.PI) / 4) * 16} y1={34 + Math.sin((i * Math.PI) / 4) * 16} x2={58 + Math.cos((i * Math.PI) / 4) * 21} y2={34 + Math.sin((i * Math.PI) / 4) * 21} stroke="#f2b84b" strokeWidth={2} strokeLinecap="round" />
            ))}
            <text x={58} y={62} textAnchor="middle" fontSize={8} fill="#8a6a2c" fontWeight={700}>
              {sign ?? 'ひだまり'}
            </text>
          </g>
          <Window id={id} x={118} y={22} w={64} h={44} time={time} weather={weather} />
          <Shelf x={238} y={38} w={70} rows={3} seed={2} />
          <rect x={20} y={74} width={16} height={22} fill="#fff" stroke="#e0d3b0" transform="rotate(-6 28 85)" />
          <circle cx={28} cy={82} r={4} fill="#f08a7a" transform="rotate(-6 28 85)" />
          <Table x={110} w={110} h={20} color="#d9b27a" />
          <Plant x={226} y={FLOOR} />
        </Room>
      );
    case 'hidamari_office':
      return (
        <Room wall="#e4ebe3" floor="#b9a184">
          <Window id={id} x={30} y={24} w={52} h={42} time={time} weather={weather} />
          <Clock x={150} y={26} hour={time === 'evening' ? 6 : 2} />
          <rect x={232} y={22} width={34} height={38} fill="#fff" stroke="#cfd6cc" />
          <rect x={232} y={22} width={34} height={8} fill="#d9734e" />
          {Array.from({ length: 12 }, (_, i) => (
            <rect key={i} x={235 + (i % 4) * 7.5} y={33 + Math.floor(i / 4) * 8} width={5} height={5} fill={i === 7 ? '#d9534f' : '#e6e6e6'} />
          ))}
          <Table x={150} w={130} h={22} color="#c6ab86" />
          <rect x={196} y={84} width={30} height={18} rx={1.5} fill="#3a3f4a" />
          <rect x={198} y={86} width={26} height={13} fill="#9fd3ea" className="screen-glow" />
          <rect x={240} y={90} width={18} height={10} fill="#f0d9a8" />
          <rect x={241} y={86} width={18} height={4} fill="#e0c48a" />
          <rect x={168} y={94} width={10} height={6} rx={1} fill="#2a2d36" />
        </Room>
      );
    case 'city_office':
      return (
        <Room wall="#e2e7ec" floor="#a9b2ba">
          <rect x={0} y={20} width={W} height={10} fill="#cfd8e0" />
          <text x={160} y={28} textAnchor="middle" fontSize={7} fill="#4b5a68">
            こども・子育て窓口（架空）
          </text>
          <rect x={150} y={78} width={160} height={44} fill="#cdd6de" />
          <rect x={150} y={74} width={160} height={6} fill="#b5c1cc" />
          <rect x={240} y={44} width={22} height={14} rx={2} fill="#2f3a46" />
          <text x={251} y={54} textAnchor="middle" fontSize={8} fill="#7ef0a0" className="number-blink">
            27
          </text>
          <rect x={20} y={100} width={80} height={6} rx={2} fill="#6b7b8a" />
          <rect x={26} y={106} width={4} height={16} fill="#596875" />
          <rect x={90} y={106} width={4} height={16} fill="#596875" />
          <rect x={190} y={68} width={20} height={6} fill="#fff" stroke="#ccc" />
        </Room>
      );
    case 'workplace':
      return (
        <Room wall="#dde2ea" floor="#9aa3ae">
          <Window id={id} x={22} y={20} w={90} h={52} time={time} weather={weather} />
          <Clock x={170} y={28} hour={7} />
          {[136, 214].map((x) => (
            <g key={x}>
              <Table x={x} w={70} h={24} color="#c8ccd2" />
              <rect x={x + 22} y={82} width={26} height={16} rx={1.5} fill="#3a3f4a" />
              <rect x={x + 24} y={84} width={22} height={11} fill="#cfe4f0" className="screen-glow" />
            </g>
          ))}
          <rect x={258} y={88} width={16} height={6} fill="#fff" />
          <rect x={259} y={84} width={16} height={6} fill="#f4f4f4" />
        </Room>
      );
    case 'studio':
      return (
        <Room wall="#f7f3ea" floor="#cdb08c">
          <defs>
            <clipPath id="studio-win">
              <rect x={96} y={18} width={128} height={62} />
            </clipPath>
          </defs>
          <rect x={93} y={15} width={134} height={68} fill="#fff" stroke="#d8cfbf" />
          <g clipPath="url(#studio-win)">
            <rect x={96} y={18} width={128} height={62} fill="#a9d8ee" />
            <path d="M96,56 l22,-18 l20,14 l26,-22 l30,24 l30,-10 v40 h-128 z" fill="#8fb39a" />
            <rect x={96} y={62} width={128} height={18} fill="#6fa8c9" />
            <g className="shimmer" stroke="#fff" strokeWidth={1} opacity={0.7}>
              <line x1={110} y1={68} x2={124} y2={68} />
              <line x1={150} y1={73} x2={168} y2={73} />
              <line x1={190} y1={67} x2={204} y2={67} />
            </g>
          </g>
          {[40, 262].map((x, i) => (
            <g key={x}>
              <path d={`M${x},${FLOOR} l10,-56 l10,56 M${x + 4},${FLOOR - 20} h12`} stroke="#9a7650" strokeWidth={2} fill="none" />
              <rect x={x - 6} y={52} width={32} height={26} fill="#fff" stroke="#ddd" />
              <path d={i === 0 ? `M${x - 4},72 q10,-14 28,-4` : `M${x - 3},70 q14,6 26,-10`} stroke={i === 0 ? '#6fa8c9' : '#d9734e'} strokeWidth={2.5} fill="none" />
            </g>
          ))}
          <ellipse cx={160} cy={116} rx={12} ry={4} fill="#e9d7b5" />
          {['#d9534f', '#e9c46a', '#4f8f8a', '#4a5bb0'].map((c, i) => (
            <circle key={c} cx={153 + i * 5} cy={115} r={1.6} fill={c} />
          ))}
        </Room>
      );
    case 'riverside':
      return (
        <g>
          <defs>
            <linearGradient id="river-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={skyColors(time, weather)[0]} />
              <stop offset="1" stopColor={skyColors(time, weather)[1]} />
            </linearGradient>
          </defs>
          <rect x={0} y={0} width={W} height={H} fill="url(#river-sky)" />
          {time === 'evening' && <circle cx={248} cy={64} r={16} fill="#f7c873" opacity={0.95} />}
          <path d="M0,74 l30,-8 l24,6 l22,-12 l30,10 l40,-6 l30,8 l40,-10 l36,8 l40,-4 l28,8 v20 h-320 z" fill="#9db7a6" opacity={0.8} />
          {[24, 52, 70, 210, 232, 290].map((x, i) => (
            <rect key={x} x={x} y={62 - (i % 3) * 5} width={10} height={14 + (i % 3) * 5} fill="#8aa293" />
          ))}
          <rect x={0} y={86} width={W} height={18} fill="#6fa8c9" />
          <g className="shimmer" stroke="#fff" strokeWidth={1} opacity={0.6}>
            <line x1={30} y1={92} x2={52} y2={92} />
            <line x1={120} y1={98} x2={146} y2={98} />
            <line x1={220} y1={92} x2={240} y2={92} />
          </g>
          <path d={`M0,104 q80,-6 160,0 t160,0 V${H} H0 z`} fill="#8bbf7a" />
          <rect x={0} y={FLOOR} width={W} height={H - FLOOR} fill="#7aae6b" />
          {/* 赤とんぼ（夏の終わり） */}
          {[0, 1, 2].map((i) => (
            <g key={i} className="dragonfly" style={{ animationDelay: `${i * 1.7}s` }}>
              <g transform={`translate(${70 + i * 80} ${40 + (i % 2) * 14})`}>
                <line x1={-5} y1={0} x2={5} y2={0} stroke="#c8503a" strokeWidth={1.4} strokeLinecap="round" />
                <ellipse cx={1} cy={-2} rx={3.2} ry={1.2} fill="#ffffffaa" />
                <ellipse cx={1} cy={2} rx={3.2} ry={1.2} fill="#ffffffaa" />
              </g>
            </g>
          ))}
        </g>
      );
    case 'calendar':
      return <CalendarWall month={month} date={date} />;
    case 'classroom':
      return (
        <Room wall="#eef0e6" floor="#c7a983">
          <rect x={70} y={18} width={150} height={56} rx={2} fill="#3f6b55" stroke="#a98a62" strokeWidth={3} />
          <text x={145} y={38} textAnchor="middle" fontSize={8} fill="#f1f1e6">
            {`${month}月${date}日　${subject ?? '美術'}`}
          </text>
          <path d="M92,58 q14,-12 28,0 t28,0 t28,0" stroke="#f1f1e6" strokeWidth={1} fill="none" opacity={0.8} />
          <rect x={70} y={74} width={150} height={4} fill="#a98a62" />
          <Window id={id} x={246} y={24} w={56} h={46} time={time} weather={weather} />
          {[20, 120, 220].map((x) => (
            <Table key={x} x={x} w={56} h={22} color="#d8bf95" />
          ))}
          <rect x={40} y={93} width={18} height={4} fill="#fff" />
          <rect x={244} y={93} width={18} height={4} fill="#fff" />
          <Clock x={40} y={30} hour={time === 'evening' ? 4 : 11} />
        </Room>
      );
    case 'festival':
      return (
        <g>
          <rect x={0} y={0} width={W} height={H} fill="#232a4d" />
          {[0, 1, 2].map((i) => (
            <g key={i} className="firework" style={{ animationDelay: `${i * 1.3}s`, transformOrigin: `${70 + i * 90}px ${30 + (i % 2) * 10}px` }}>
              {Array.from({ length: 10 }, (_, k) => (
                <line
                  key={k}
                  x1={70 + i * 90}
                  y1={30 + (i % 2) * 10}
                  x2={70 + i * 90 + Math.cos((k * Math.PI) / 5) * 14}
                  y2={30 + (i % 2) * 10 + Math.sin((k * Math.PI) / 5) * 14}
                  stroke={['#f6d36b', '#f29b6b', '#9fd3ea'][i]}
                  strokeWidth={1.4}
                  strokeLinecap="round"
                />
              ))}
            </g>
          ))}
          <path d={`M0,58 Q80,72 160,58 T320,58`} stroke="#5a4a3a" strokeWidth={0.8} fill="none" />
          {Array.from({ length: 9 }, (_, i) => {
            const x = 18 + i * 36;
            const y = 58 + Math.sin((i / 8) * Math.PI * 2) * 6 + 5;
            return (
              <g key={i} className="lamp-sway" style={{ transformOrigin: `${x}px ${y - 6}px`, animationDelay: `${i * 0.3}s` }}>
                <ellipse cx={x} cy={y} rx={5} ry={6.5} fill={i % 2 ? '#e8553f' : '#f2a65a'} />
                <ellipse cx={x} cy={y} rx={9} ry={10} fill="#ffcf7a" opacity={0.18} />
              </g>
            );
          })}
          <rect x={210} y={76} width={96} height={46} fill="#7a4b3a" />
          <path d="M204,78 h108 l-6,-12 h-96 z" fill="#d9534f" />
          <path d="M204,78 h108" stroke="#fff" strokeDasharray="9 9" strokeWidth={3} />
          <text x={258} y={100} textAnchor="middle" fontSize={9} fill="#ffe8a3" fontWeight={700}>
            かき氷
          </text>
          <rect x={0} y={FLOOR} width={W} height={H - FLOOR} fill="#4a4036" />
        </g>
      );
  }
}

/** 壁かけカレンダー（締切などの「日付」の場面）。 */
function CalendarWall({ month, date }: { month: number; date: number }) {
  const first = new Date(Date.UTC(2025, month - 1, 1)).getUTCDay();
  const days = new Date(Date.UTC(2025, month, 0)).getUTCDate();
  const cell = 13;
  const x0 = 160 - (7 * cell) / 2;
  return (
    <Room wall="#efe8da" floor="#c4a27e">
      <rect x={x0 - 8} y={10} width={7 * cell + 16} height={104} fill="#fff" stroke="#d8cfbf" />
      <rect x={x0 - 8} y={10} width={7 * cell + 16} height={18} fill="#4f8f8a" />
      <text x={160} y={23} textAnchor="middle" fontSize={10} fill="#fff" fontWeight={700}>
        {month}月
      </text>
      {Array.from({ length: days }, (_, i) => {
        const k = i + first;
        const cx = x0 + (k % 7) * cell + cell / 2;
        const cy = 40 + Math.floor(k / 7) * 14;
        return (
          <g key={i}>
            <text x={cx} y={cy} textAnchor="middle" fontSize={7} fill={k % 7 === 0 ? '#c0574a' : '#555'}>
              {i + 1}
            </text>
            {i + 1 === date && <circle className="circle-draw" cx={cx} cy={cy - 2.5} r={6} fill="none" stroke="#d9534f" strokeWidth={1.6} pathLength={1} />}
          </g>
        );
      })}
    </Room>
  );
}
