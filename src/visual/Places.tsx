/**
 * 場面の背景（オリジナルの平面イラスト）。座標は viewBox 0 0 320 150、床の線は y=FLOOR。
 * 動き（雨・湯気・時計・とんぼなど）は CSS のアニメーションで、動きを減らす設定では止まる。
 */
import type { LOOKS, MOTIFS, Place, SCENERIES, Stage } from '@/schemas/content';

export const W = 320;
export const H = 150;
export const FLOOR = 122;

export type Weather = 'rain' | 'snow' | 'clear';
export type SceneTime = Stage['time'];

export type Scenery = (typeof SCENERIES)[number];
export type Motif = (typeof MOTIFS)[number];
export type Look = (typeof LOOKS)[number];
export type BackdropProps = { time: SceneTime; weather: Weather; month: number; date: number };
/** 作品ごとの見せ方: 居場所の看板・黒板の教科・窓口の名札・屋外の景色・希望の種類・季節。 */
export type BackdropWork = { sign?: string; subject?: string; label?: string; scenery: Scenery; motif: Motif; look?: Look };

const SKY: Record<SceneTime, [string, string]> = {
  morning: ['#fde9c9', '#cfe6ee'],
  day: ['#a9d8ee', '#e3f3f8'],
  evening: ['#f4a77c', '#f8d9a8'],
  night: ['#1f2748', '#3b4670'],
};

function skyColors(time: SceneTime, weather: Weather): [string, string] {
  if (weather === 'rain' && time !== 'night') return ['#aebdc6', '#d7dfe3'];
  if (weather === 'snow' && time !== 'night') return ['#c7d2da', '#eef2f5'];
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
        {weather === 'snow' && (
          <g fill="#fff">
            {Array.from({ length: Math.ceil(w / 8) }, (_, i) => (
              <circle key={i} className="snow-fall" style={{ animationDelay: `${(i * 0.6) % 3}s` }} cx={x + i * 8 + 3} cy={y + ((i * 11) % h) - 6} r={1} />
            ))}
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

/** 希望のポスター（物語の小道具・架空）。絵柄は作品の希望の種類で変わる。 */
function HopePoster({ x, y, s = 1, motif }: { x: number; y: number; s?: number; motif: Motif }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect width={26} height={34} fill="#fff7e6" stroke="#d6c7a8" />
      <PosterArt motif={motif} />
      <rect x={-1} y={-2} width={4} height={4} fill="#d9534f" transform="rotate(20)" />
    </g>
  );
}

function PosterArt({ motif }: { motif: Motif }) {
  switch (motif) {
    case 'art':
      return (
        <>
          <circle cx={13} cy={12} r={7} fill="#f2a65a" />
          <path d="M3,30 q6,-10 10,-4 q5,-8 10,4 z" fill="#4f8f8a" />
        </>
      );
    case 'language':
      return (
        <>
          <rect x={3} y={5} width={14} height={10} rx={4} fill="#447d62" />
          <path d="M7,15 l-1,4 l4,-4" fill="#447d62" />
          <rect x={10} y={17} width={13} height={9} rx={4} fill="#a26043" />
          <path d="M6,9 h8 M6,11.5 h5 M13,21 h7 M13,23 h4" stroke="#fff" strokeWidth={1} />
        </>
      );
    case 'football':
      return (
        <>
          <rect x={3} y={6} width={20} height={20} fill="#3f8a5c" />
          <path d="M3,16 h20 M13,6 v20" stroke="#cfe6d4" strokeWidth={0.8} />
          <circle cx={13} cy={16} r={4} fill="#fff" stroke="#24392c" strokeWidth={0.8} />
        </>
      );
    case 'theatre':
      return (
        <>
          <rect x={3} y={5} width={20} height={23} fill="#2c3046" />
          <path d="M3,5 h6 q-1,12 -6,16 z M23,5 h-6 q1,12 6,16 z" fill="#914456" />
          <path d="M13,5 L8,25 h10 z" fill="#ffc382" opacity={0.7} />
        </>
      );
    case 'music':
      return (
        <>
          {[8, 11, 14, 17, 20].map((y) => (
            <line key={y} x1={3} y1={y} x2={23} y2={y} stroke="#ae9d86" strokeWidth={0.6} />
          ))}
          <ellipse cx={9} cy={18} rx={2.6} ry={1.8} fill="#ae674d" />
          <ellipse cx={17} cy={14} rx={2.6} ry={1.8} fill="#ae674d" />
          <path d="M11.4,18 v-10 M19.4,14 v-10" stroke="#ae674d" strokeWidth={1} />
        </>
      );
    case 'science':
      return (
        <>
          <path d="M10,5 h6 v7 l6,13 h-18 l6,-13 z" fill="#e6f2f1" stroke="#426771" strokeWidth={0.9} />
          <path d="M6,22 l3,-6 h8 l3,6 z" fill="#628d91" />
          <path d="M13,1 q2,3 0,4 q-2,-1 0,-4" fill="#6fa8c9" />
        </>
      );
    case 'voice':
      return (
        <>
          <rect x={10} y={6} width={6} height={10} rx={3} fill="#4979a8" />
          <path d="M8,13 q5,7 10,0 M13,19 v4 M9,24 h8" stroke="#4979a8" strokeWidth={1} fill="none" />
          <path d="M4,8 q-2,4 0,8 M22,8 q2,4 0,8" stroke="#ab6648" strokeWidth={1} fill="none" />
        </>
      );
  }
}

/** 屋外の景色（riverside）。作品の舞台ごとに、景色と小さな動きを変える。 */
function Outdoor({ scenery, time, weather }: { scenery: Scenery; time: SceneTime; weather: Weather }) {
  const [top, bottom] = skyColors(time, weather);
  const sky = (
    <>
      <defs>
        <linearGradient id={`sky-${scenery}-${time}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={W} height={H} fill={`url(#sky-${scenery}-${time})`} />
      {time === 'evening' && weather === 'clear' && <circle cx={248} cy={64} r={16} fill="#f7c873" opacity={0.95} />}
      <Precip weather={weather} />
    </>
  );
  switch (scenery) {
    case 'river':
      return (
        <g>
          {sky}
          <path d="M0,74 l30,-8 l24,6 l22,-12 l30,10 l40,-6 l30,8 l40,-10 l36,8 l40,-4 l28,8 v20 h-320 z" fill="#9db7a6" opacity={0.8} />
          {[24, 52, 70, 210, 232, 290].map((x, i) => (
            <rect key={x} x={x} y={62 - (i % 3) * 5} width={10} height={14 + (i % 3) * 5} fill="#8aa293" />
          ))}
          <Water y={86} h={18} />
          <path d={`M0,104 q80,-6 160,0 t160,0 V${H} H0 z`} fill="#8bbf7a" />
          <rect x={0} y={FLOOR} width={W} height={H - FLOOR} fill="#7aae6b" />
          {/* 赤とんぼ（日本の夏の終わり） */}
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
    case 'harbor':
      return (
        <g>
          {sky}
          <path d="M0,70 q40,-14 90,-4 q50,-12 100,2 q60,-10 130,0 v20 h-320 z" fill="#93a99c" opacity={0.75} />
          {/* 灯台 */}
          <path d="M276,48 l6,0 l3,34 h-12 z" fill="#f3efe6" stroke="#b9b2a4" strokeWidth={0.6} />
          <rect x={274} y={56} width={14} height={4} fill="#c0574a" />
          <rect x={276} y={44} width={6} height={5} fill="#f7c873" className="screen-glow" />
          <Water y={80} h={30} deep />
          {[60, 170].map((x, i) => (
            <g key={x} className="bob" style={{ animationDelay: `${i * 1.1}s` }}>
              <path d={`M${x},92 h34 l-6,8 h-22 z`} fill={i ? '#4a5bb0' : '#c0574a'} />
              <line x1={x + 14} y1={92} x2={x + 14} y2={72} stroke="#5a4a3a" strokeWidth={1} />
              <path d={`M${x + 15},74 l12,15 h-12 z`} fill="#fff" />
            </g>
          ))}
          {/* 防波堤 */}
          <path d={`M0,110 h320 V${H} H0 z`} fill="#a9a196" />
          <path d={`M0,110 h320`} stroke="#8c857a" strokeWidth={2} />
          <rect x={0} y={FLOOR} width={W} height={H - FLOOR} fill="#9a9286" />
          <Birds />
        </g>
      );
    case 'fjord':
      return (
        <g>
          {sky}
          <path d="M0,30 l40,10 l30,24 l20,24 h-90 z" fill="#5d7480" />
          <path d="M320,22 l-50,14 l-34,30 l-20,22 h104 z" fill="#4f6672" />
          <path d="M20,40 l10,4 l-6,6 z M300,30 l-12,4 l8,6 z" fill="#f4f6f8" />
          <path d="M60,62 l40,-18 l40,16 l50,-20 l40,22 v26 h-170 z" fill="#6e8794" opacity={0.85} />
          <Water y={86} h={18} />
          <path d={`M0,104 q80,-6 160,0 t160,0 V${H} H0 z`} fill="#7fb06e" />
          <rect x={0} y={FLOOR} width={W} height={H - FLOOR} fill="#6fa25f" />
          {/* 草のグラウンドのすみの小さなゴール */}
          <path d={`M250,${FLOOR - 2} v-18 h40 v18`} stroke="#fff" strokeWidth={1.6} fill="none" />
          <path d={`M252,${FLOOR - 18} l6,6 h26 l6,-6`} stroke="#ffffff88" strokeWidth={0.6} fill="none" />
          <Birds />
        </g>
      );
    case 'city_park':
      return (
        <g>
          {sky}
          {/* 遠くの街 */}
          {[8, 34, 60, 96, 130, 172, 204, 240, 268, 296].map((x, i) => (
            <rect key={x} x={x} y={44 + (i % 4) * 8} width={20 + (i % 3) * 4} height={60} fill="#9aa6b5" opacity={0.7} />
          ))}
          <path d={`M0,96 q160,-12 320,0 V${H} H0 z`} fill="#86b86c" />
          <path d={`M110,${H} q30,-30 100,-40`} stroke="#d8c39a" strokeWidth={9} fill="none" />
          {[34, 286].map((x, i) => (
            <g key={x} className="lamp-sway" style={{ transformOrigin: `${x}px ${FLOOR}px`, animationDelay: `${i}s` }}>
              <path d={`M${x},${FLOOR} q-3,-30 2,-56`} stroke="#8a6443" strokeWidth={3} fill="none" />
              {[-1, 1, -0.4, 0.5].map((d, k) => (
                <path key={k} d={`M${x + 2},${FLOOR - 56} q${d * 14},${-8 + k * 3} ${d * 24},${6 + k * 2}`} stroke="#4f8f5c" strokeWidth={4} fill="none" strokeLinecap="round" />
              ))}
            </g>
          ))}
          <rect x={0} y={FLOOR} width={W} height={H - FLOOR} fill="#7aae6b" />
          {[0, 1].map((i) => (
            <g key={i} className="dragonfly" style={{ animationDelay: `${i * 2.1}s` }}>
              <g transform={`translate(${100 + i * 110} ${60 + i * 8})`}>
                <path d="M0,0 l-4,-3 v6 z M0,0 l4,-3 v6 z" fill={i ? '#f2b84b' : '#e8553f'} />
              </g>
            </g>
          ))}
        </g>
      );
    case 'highland':
      return (
        <g>
          {sky}
          <path d="M0,78 q60,-22 120,-6 q60,-20 120,-4 q40,-8 80,0 v40 h-320 z" fill="#a7b27e" />
          <path d={`M0,96 q90,-16 180,-4 q80,-10 140,0 V${H} H0 z`} fill="#c2b06a" />
          {/* アカシア */}
          {[70, 238].map((x, i) => (
            <g key={x}>
              <path d={`M${x},${FLOOR - 6} v-34`} stroke="#6b4a32" strokeWidth={2.4} />
              <ellipse cx={x} cy={FLOOR - 44} rx={26 - i * 4} ry={6} fill="#5f7d3a" />
            </g>
          ))}
          <path d={`M150,${H} q10,-26 40,-44`} stroke="#b4643c" strokeWidth={8} fill="none" opacity={0.8} />
          <rect x={0} y={FLOOR} width={W} height={H - FLOOR} fill="#b7a35f" />
          <Birds />
        </g>
      );
    case 'town':
      return (
        <g>
          {sky}
          {[0, 52, 104, 214, 266].map((x, i) => (
            <g key={x}>
              <rect x={x + 4} y={58 + (i % 2) * 6} width={44} height={50} fill={['#e9d7b5', '#cfe0d2', '#f0c9b4', '#d6dcef', '#efe2a8'][i]} />
              <path d={`M${x},${60 + (i % 2) * 6} l26,-16 l26,16 z`} fill="#8a6a52" />
              <rect x={x + 18} y={82 + (i % 2) * 6} width={12} height={20} fill="#7b5b45" />
            </g>
          ))}
          <rect x={0} y={104} width={W} height={H - 104} fill="#b9ad98" />
          {/* 水たまり（雨のたびに水びたしになる道） */}
          {[70, 170, 250].map((x, i) => (
            <g key={x}>
              <ellipse cx={x} cy={FLOOR + 6 + (i % 2) * 6} rx={34 - i * 4} ry={5} fill="#8fb7cf" opacity={0.85} />
              <ellipse className="ripple" style={{ animationDelay: `${i * 0.8}s`, transformOrigin: `${x}px ${FLOOR + 6 + (i % 2) * 6}px` }} cx={x} cy={FLOOR + 6 + (i % 2) * 6} rx={8} ry={1.6} fill="none" stroke="#fff" strokeWidth={0.6} />
            </g>
          ))}
        </g>
      );
  }
}

function Water({ y, h, deep = false }: { y: number; h: number; deep?: boolean }) {
  return (
    <>
      <rect x={0} y={y} width={W} height={h} fill={deep ? '#4f86a8' : '#6fa8c9'} />
      <g className="shimmer" stroke="#fff" strokeWidth={1} opacity={0.6}>
        <line x1={30} y1={y + 6} x2={52} y2={y + 6} />
        <line x1={120} y1={y + 12} x2={146} y2={y + 12} />
        <line x1={220} y1={y + 6} x2={240} y2={y + 6} />
      </g>
    </>
  );
}

/** 空をゆく鳥（カモメなど）。 */
function Birds() {
  return (
    <>
      {[0, 1, 2].map((i) => (
        <g key={i} className="glide" style={{ animationDelay: `${i * 2.3}s` }}>
          <path d={`M${60 + i * 70},${30 + (i % 2) * 12} q4,-4 8,0 q4,-4 8,0`} stroke="#4a4f5a" strokeWidth={1.2} fill="none" strokeLinecap="round" />
        </g>
      ))}
    </>
  );
}

function Rain() {
  return (
    <g className="rain" stroke="#ffffffaa" strokeWidth={0.8}>
      {Array.from({ length: 14 }, (_, i) => (
        <line key={i} x1={10 + i * 23} y1={(i * 17) % 60} x2={6 + i * 23} y2={((i * 17) % 60) + 8} />
      ))}
    </g>
  );
}

/** 雨・雪（屋外）。 */
function Precip({ weather }: { weather: Weather }) {
  if (weather === 'rain') return <Rain />;
  if (weather === 'snow') return <Falling kind="snow" count={22} />;
  return null;
}

const FALL_COLORS: Record<'snow' | 'leaf' | 'petal', string[]> = {
  snow: ['#ffffff'],
  leaf: ['#d9733f', '#e3a13b', '#b8452f', '#c98b2b'],
  petal: ['#f6c1d0', '#f9dbe4', '#f4d35e'],
};

/** 舞い落ちるもの（雪・落ち葉・花びら）。位置は固定の式で決める（毎回同じ）。 */
function Falling({ kind, count }: { kind: 'snow' | 'leaf' | 'petal'; count: number }) {
  const colors = FALL_COLORS[kind];
  return (
    <g pointerEvents="none">
      {Array.from({ length: count }, (_, i) => {
        const x = (i * 47 + 13) % W;
        const y = (i * 29) % 70;
        const fill = colors[i % colors.length]!;
        const style = { animationDelay: `${((i * 0.73) % 6).toFixed(2)}s`, animationDuration: `${6 + (i % 4)}s` };
        if (kind === 'snow') return <circle key={i} className="snow-fall" style={style} cx={x} cy={y} r={1 + (i % 3) * 0.4} fill={fill} />;
        return (
          <g key={i} className={kind === 'leaf' ? 'leaf-fall' : 'petal-fall'} style={style}>
            {kind === 'leaf' ? (
              <path d={`M${x},${y} q3,-3 6,0 q-3,3 -6,0 z`} fill={fill} />
            ) : (
              <ellipse cx={x} cy={y} rx={1.8} ry={1.1} fill={fill} />
            )}
          </g>
        );
      })}
    </g>
  );
}

/** 季節の見た目を屋外の場面に重ねる（雪の積もった地面・落ち葉・花びら・雨季の水たまり）。 */
function SeasonLayer({ look, weather, place, scenery }: { look: Look; weather: Weather; place: Place; scenery: Scenery }) {
  switch (look) {
    case 'snow':
      return (
        <g pointerEvents="none">
          {place === 'field' && <rect x={0} y={62} width={W} height={H - 62} fill="#f4f7fa" opacity={0.6} />}
          <path d={`M0,${FLOOR - 6} q40,-6 80,-2 t80,0 t80,-3 t80,2 V${H} H0 z`} fill="#f4f7fa" opacity={0.92} />
          <path d={`M0,${FLOOR - 6} q40,-6 80,-2 t80,0 t80,-3 t80,2`} stroke="#d5dee6" fill="none" />
          {weather !== 'snow' && <Falling kind="snow" count={8} />}
        </g>
      );
    case 'autumn':
      return (
        <g pointerEvents="none">
          <rect x={0} y={0} width={W} height={H} fill="#d98a3a" opacity={0.1} />
          {[40, 110, 190, 260].map((x, i) => (
            <ellipse key={x} cx={x} cy={FLOOR + 6 + (i % 2) * 6} rx={10} ry={2} fill="#c96a35" opacity={0.6} />
          ))}
          <Falling kind="leaf" count={10} />
        </g>
      );
    case 'blossom':
      return <Falling kind="petal" count={14} />;
    case 'rainy':
      if (scenery === 'town' && place === 'riverside') return null; // 町の景色には水たまりがすでにある
      return (
        <g pointerEvents="none">
          {[60, 170, 270].map((x) => (
            <ellipse key={x} cx={x} cy={FLOOR + 14} rx={18} ry={3} fill="#8fb0c4" opacity={0.7} />
          ))}
        </g>
      );
    default:
      return null;
  }
}

/** 屋外の場面か（季節の見た目を重ねる）。 */
const OUTSIDE: ReadonlySet<Place> = new Set<Place>(['riverside', 'field', 'plaza']);

export function Backdrop(props: { place: Place; work: BackdropWork } & BackdropProps) {
  const scene = <Scene {...props} />;
  const look = props.work.look ?? 'summer';
  if (!OUTSIDE.has(props.place) || look === 'summer') return scene;
  return (
    <g>
      {scene}
      <SeasonLayer look={look} weather={props.weather} place={props.place} scenery={props.work.scenery} />
    </g>
  );
}

function Scene({ place, time, weather, month, date, work }: { place: Place; work: BackdropWork } & BackdropProps) {
  const { sign, subject, label, scenery, motif } = work;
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
          <HopePoster x={208} y={26} s={0.9} motif={motif} />
        </Room>
      );
    case 'library':
      return (
        <Room wall="#ebe3d1" floor="#c4a27e">
          <Shelf x={14} y={26} w={86} rows={4} seed={1} />
          <Shelf x={232} y={26} w={76} rows={4} seed={4} />
          <rect x={128} y={30} width={74} height={50} rx={2} fill="#c9a47a" />
          <rect x={131} y={33} width={68} height={44} fill="#d9b98f" />
          <HopePoster x={136} y={38} motif={motif} />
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
            {sign && (
              <text x={58} y={62} textAnchor="middle" fontSize={8} fill="#8a6a2c" fontWeight={700}>
                {sign}
              </text>
            )}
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
            {label}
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
      return <Outdoor scenery={scenery} time={time} weather={weather} />;
    case 'calendar':
      return <CalendarWall month={month} date={date} />;
    case 'classroom':
      return (
        <Room wall="#eef0e6" floor="#c7a983">
          <rect x={70} y={18} width={150} height={56} rx={2} fill="#3f6b55" stroke="#a98a62" strokeWidth={3} />
          <text x={145} y={38} textAnchor="middle" fontSize={8} fill="#f1f1e6">
            {`${month}月${date}日${subject ? `　${subject}` : ''}`}
          </text>
          <path d="M92,58 q14,-12 28,0 t28,0 t28,0" stroke="#f1f1e6" strokeWidth={1} fill="none" opacity={0.8} />
          <rect x={70} y={74} width={150} height={4} fill="#a98a62" />
          <Window id={id} x={246} y={24} w={56} h={46} time={time} weather={weather} />
          {[20, 120, 220].map((x) => (
            <Table key={x} x={x} w={56} h={22} color="#d8bf95" />
          ))}
          {motif === 'science' ? (
            [44, 144, 244].map((x, i) => (
              <g key={x}>
                <path d={`M${x},${FLOOR - 25} h6 v-6 h-6 z M${x - 2},${FLOOR - 25} h10 l-2,-2 h-6 z`} fill="#e6f2f1" stroke="#426771" strokeWidth={0.6} />
                <circle className="activity-drip" style={{ animationDelay: `${i * 0.7}s` }} cx={x + 3} cy={FLOOR - 38} r={1.2} fill="#6fa8c9" />
              </g>
            ))
          ) : (
            <>
              <rect x={40} y={93} width={18} height={4} fill="#fff" />
              <rect x={244} y={93} width={18} height={4} fill="#fff" />
            </>
          )}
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
    case 'stage':
      return (
        <g>
          <rect x={0} y={0} width={W} height={H} fill="#2c3046" />
          <path d="M0,0 H70 Q60,50 30,74 L40,122 H0 Z M320,0 H250 Q260,50 290,74 L280,122 H320 Z" fill="#914456" />
          <path d="M0,0 H320 V12 Q160,22 0,12 Z" fill="#7a3346" />
          <rect x={0} y={FLOOR - 8} width={W} height={H - FLOOR + 8} fill="#725343" />
          <rect x={0} y={FLOOR - 8} width={W} height={3} fill="#8c6a55" />
          <g className="spot-sweep" style={{ transformOrigin: '160px 0px' }}>
            <path d={`M150,0 L110,${FLOOR - 4} H210 L170,0 Z`} fill="#fff2c4" opacity={0.22} />
            <ellipse cx={160} cy={FLOOR - 4} rx={50} ry={6} fill="#fff2c4" opacity={0.35} />
          </g>
          {motif === 'music' ? (
            <>
              {[70, 120, 200, 250].map((x) => (
                <path key={x} d={`M${x},${FLOOR - 6} v-26 M${x - 7},${FLOOR - 36} h14 l-2,6 h-10 z`} stroke="#c9ccd6" strokeWidth={1.2} fill="#c9ccd6" />
              ))}
              {[0, 1, 2, 3].map((i) => (
                <text key={i} className="note-rise" style={{ animationDelay: `${i * 0.9}s` }} x={96 + i * 40} y={70} fontSize={12} fill="#f6d36b">
                  {i % 2 ? '♫' : '♪'}
                </text>
              ))}
            </>
          ) : (
            <g opacity={0.8}>
              <path d={`M84,${FLOOR - 8} v-30 m-10,6 q10,-22 20,0`} stroke="#5d7a4e" strokeWidth={3} fill="none" />
              <rect x={220} y={FLOOR - 32} width={30} height={24} fill="#a07c5a" />
              <rect x={228} y={FLOOR - 26} width={14} height={10} fill="#f6d36b" opacity={0.6} />
            </g>
          )}
        </g>
      );
    case 'assembly':
      return (
        <Room wall="#e6e2d6" floor="#a88f72">
          <rect x={60} y={16} width={200} height={14} rx={2} fill="#4979a8" />
          <text x={160} y={26} textAnchor="middle" fontSize={7} fill="#fff" fontWeight={700}>
            {label}
          </text>
          {[0, 1].map((r) => (
            <path key={r} d={`M${18 + r * 10},${92 + r * 14} q142,-${18 - r * 4} ${284 - r * 20},0`} stroke="#8a6443" strokeWidth={7} fill="none" opacity={0.85} />
          ))}
          {/* 演台とマイク。話しはじめると、声の輪が広がる */}
          <path d={`M146,${FLOOR} v-30 h28 v30 z`} fill="#7b5b45" />
          <path d={`M160,${FLOOR - 30} l6,-12`} stroke="#3a3f4a" strokeWidth={1.4} />
          <circle cx={166} cy={FLOOR - 43} r={2.4} fill="#3a3f4a" />
          {[0, 1, 2].map((i) => (
            <circle key={i} className="ripple" style={{ animationDelay: `${i * 0.7}s`, transformOrigin: `166px ${FLOOR - 43}px` }} cx={166} cy={FLOOR - 43} r={8} fill="none" stroke="#4979a8" strokeWidth={0.8} />
          ))}
        </Room>
      );
    case 'field':
      return (
        <g>
          <rect x={0} y={0} width={W} height={H} fill={skyColors(time, weather)[1]} />
          <rect x={0} y={0} width={W} height={50} fill={skyColors(time, weather)[0]} opacity={0.7} />
          {[20, 60, 260, 300].map((x) => (
            <ellipse key={x} cx={x} cy={58} rx={22} ry={16} fill="#5f8a5a" />
          ))}
          <rect x={0} y={62} width={W} height={H - 62} fill="#5fa060" />
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={i * 80} y={62} width={40} height={H - 62} fill="#68a868" />
          ))}
          <path d={`M10,72 H310 M160,72 V${H}`} stroke="#e8f3e8" strokeWidth={1.2} />
          <ellipse cx={160} cy={100} rx={26} ry={8} fill="none" stroke="#e8f3e8" strokeWidth={1.2} />
          <path d={`M276,${FLOOR - 4} v-34 h36 v34`} stroke="#fff" strokeWidth={2} fill="none" />
          <path d={`M278,${FLOOR - 36} l6,8 h22`} stroke="#ffffff77" strokeWidth={0.6} fill="none" />
          <g className="ball-roll">
            <circle cx={200} cy={FLOOR + 2} r={4} fill="#fff" stroke="#24392c" strokeWidth={0.8} />
          </g>
          <Precip weather={weather} />
        </g>
      );
    case 'plaza': {
      const lit = time === 'evening' || time === 'night';
      return (
        <g>
          <rect x={0} y={0} width={W} height={H} fill={skyColors(time, weather)[0]} />
          <rect x={0} y={50} width={W} height={60} fill={skyColors(time, weather)[1]} opacity={0.6} />
          {[30, 290].map((x) => (
            <g key={x}>
              <rect x={x - 2} y={60} width={4} height={FLOOR - 60} fill="#6b4a32" />
              <circle cx={x} cy={56} r={20} fill="#5f8a5a" />
            </g>
          ))}
          <path d="M30,46 Q100,64 160,46 T290,46" stroke="#5a4a3a" strokeWidth={0.7} fill="none" />
          {Array.from({ length: 9 }, (_, i) => {
            const x = 44 + i * 28;
            const y = 50 + Math.sin(((i + 0.5) / 4.5) * Math.PI) * 6;
            return <circle key={i} className={lit ? 'twinkle' : undefined} style={{ animationDelay: `${i * 0.25}s` }} cx={x} cy={y} r={2.4} fill={lit ? '#ffd27a' : '#f4efe4'} />;
          })}
          {/* 屋台（文字のない看板） */}
          <rect x={206} y={80} width={70} height={42} fill="#7a5b45" />
          <path d="M200,82 h82 l-6,-12 h-70 z" fill="#4f8f8a" />
          <path d="M200,82 h82" stroke="#fff" strokeDasharray="8 8" strokeWidth={3} />
          <rect x={0} y={FLOOR} width={W} height={H - FLOOR} fill="#c8b89a" />
          <path d={`M0,${FLOOR + 10} H${W}`} stroke="#b5a585" strokeDasharray="12 6" />
          {lit && <rect x={0} y={0} width={W} height={H} fill="#1f2748" opacity={time === 'night' ? 0.35 : 0.12} pointerEvents="none" />}
        </g>
      );
    }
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
