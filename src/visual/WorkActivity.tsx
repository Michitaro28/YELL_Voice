'use client';
import { useState } from 'react';

const activities = {
  jp_summer_art: { title: '川辺のスケッチ', options: ['朝の青', '夕方の橙', '夜の紫'], colors: ['#4a91aa', '#db8458', '#776b9e'] },
  no_football_club: { title: 'パスの練習', options: ['左へパス', '中央へパス', '右へパス'], colors: ['#217463', '#317656', '#387851'] },
  br_youth_orchestra: { title: 'バイオリンの楽譜', options: ['短い音', '弾む音', '長い音'], colors: ['#ae674d', '#94648c', '#4b7896'] },
  gb_wales_theatre: { title: '舞台の照明', options: ['上手を照らす', '中央を照らす', '下手を照らす'], colors: ['#ffc382', '#b8c9fc', '#efadb9'] },
  ke_science_fair: { title: '水の通り道', options: ['砂利の層', '砂の層', '布の層'], colors: ['#807163', '#c5955f', '#628d91'] },
  ie_irish_college: { title: 'ことばの練習帳', options: ['こんにちは', 'ありがとう', 'さようなら'], colors: ['#447d62', '#a26043', '#535c8b'] },
  ph_children_congress: { title: 'みんなで見る町の地図', options: ['学校に印を置く', '公園に印を置く', '道に印を置く'], colors: ['#4979a8', '#638452', '#ab6648'] },
} as const;

export function hasActivity(work: string, event: string) {
  return work in activities && ['poster', 'discover', 'workshop', 'the_day', 'art_class'].includes(event);
}

function ActivityPicture({ work, pick, color }: { work: string; pick: number; color: string }) {
  switch (work) {
    case 'jp_summer_art':
      return <>
        <rect width="360" height="140" fill={['#e1eff0', '#ffe3bf', '#d9d7e8'][pick]} />
        <circle cx={80 + 90 * pick} cy={32 + pick * 7} r="17" fill="#fff4d4" />
        <path d="M0 75 Q54 30 112 65 T226 54 T360 65 V140 H0Z" fill="#69847b"/>
        <path d="M0 91 Q58 60 124 87 T255 72 T360 78 V140 H0Z" fill="#99a985"/>
        <path d="M175 72 Q124 89 204 92 Q275 98 192 115 L134 140 H300 Q342 114 253 98 Q176 81 194 72" fill={color}/>
        <path className="activity-ink" pathLength="1" d="M179 76 Q137 87 220 96 T203 127" fill="none" stroke="#f6e4c1" strokeWidth="3"/>
      </>;
    case 'no_football_club': {
      const x = [68, 180, 292][pick];
      const path = `M180 114 Q${x} 84 ${x} 44`;
      return <>
        <rect width="360" height="140" fill={color}/><path d="M18 13H342V127H18Z M18 70H342 M134 13V32H226V13" fill="none" stroke="#c6dbc6" strokeWidth="2"/>
        <circle cx="180" cy="70" r="24" fill="none" stroke="#c6dbc6"/>
        {[68,180,292].map(x => <circle key={x} cx={x} cy="34" r="8" fill="#ffd481"/>)}
        <path className="activity-ink" pathLength="1" d={path} stroke="#fff" strokeWidth="3" fill="none"/>
        <circle className="activity-ball" style={{offsetPath: `path('${path}')`}} r="6" fill="#fff" stroke="#24392c" strokeWidth="2"/>
      </>;
    }
    case 'br_youth_orchestra':
      return <>
        <rect width="360" height="140" fill="#fbefd9"/>
        {[44,54,64,74,84].map(y => <path key={y} d={`M24 ${y}H336`} stroke="#ae9d86"/>)}
        {(pick === 0 ? [60,95,130,165,200,235,270,305] : pick === 1 ? [60,110,140,190,220,270] : [65,165,265]).map((x,i) => {
          const y = 79 - (i % 4) * 5;
          return <g className="activity-note" key={x} style={{animationDelay: i * 0.07 + 's'}}><ellipse cx={x} cy={y} rx="9" ry="6" fill={pick === 2 ? '#fbefd9' : color} stroke={color} strokeWidth="3" transform={`rotate(-18 ${x} ${y})`}/><path d={`M${x+8} ${y}v-34`} stroke={color} strokeWidth="3"/></g>;
        })}
      </>;
    case 'gb_wales_theatre': {
      const x = [277,180,83][pick]!;
      return <>
        <rect width="360" height="140" fill="#2c3046"/><path d="M0 0H78Q66 41 37 65L49 140H0ZM360 0H282Q294 41 323 65L311 140H360Z" fill="#914456"/>
        <path d="M0 122H360V140H0Z" fill="#725343"/><g className="activity-light"><path d={`M180 0L${x-42} 124H${x+42}Z`} fill={color} opacity=".5"/><ellipse cx={x} cy="123" rx="42" ry="7" fill={color}/></g>
      </>;
    }
    case 'ke_science_fair':
      return <>
        <rect width="360" height="140" fill="#d9eae6"/>
        <path d="M116 13H244L228 99L192 118V132H168V118L132 99Z" fill="#f5fbf6" stroke="#426771" strokeWidth="3"/>
        {['#998777','#d8b278','#71999a'].map((c,i) => <rect key={c} x={133+i*4} y={32+i*24} width={94-i*8} height="18" rx={i===0?8:3} fill={c} opacity={i===pick?1:0.45}/>)}
        <path d={`M239 ${41+24*pick}h30`} stroke={color} strokeWidth="3"/><circle cx="273" cy={41+24*pick} r="5" fill={color}/>
        <path className="activity-drip" d="M180 8q-9 12 0 12q9 0 0-12" fill="#4598ad"/>
      </>;
    case 'ie_irish_college':
      return <>
        <rect width="360" height="140" fill="#c2d3bf"/><path d="M31 17Q105 4 180 23Q255 4 329 17V119Q246 108 180 128Q112 108 31 119Z" fill="#fff9e7" stroke="#9c987c" strokeWidth="2"/><path d="M180 23v105" stroke="#c5bda4"/>
        <text x="105" y="76" textAnchor="middle" fontSize="15" fill="#535648">{activities.ie_irish_college.options[pick]}</text>
        <text className="activity-light" x="253" y="76" textAnchor="middle" fontSize="19" fontFamily="serif" fill={color}>{['Dia duit', 'Go raibh maith agat', 'Slán'][pick]}</text>
      </>;
    default: {
      const [x,y] = [[84,52],[270,77],[178,91]][pick]!;
      return <>
        <rect width="360" height="140" fill="#f0e6cd"/><path d="M0 76L360 106M160 0L191 140" stroke="#fff" strokeWidth="17"/>
        <rect x="44" y="24" width="79" height="42" rx="3" fill="#91abb7"/><rect x="232" y="28" width="73" height="62" rx="18" fill="#9eb38f"/>
        <path d="M38 28L83 9L128 28Z" fill="#777e83"/><circle cx="266" cy="49" r="11" fill="#74946d"/>
        <g transform={`translate(${x} ${y})`}><path className="activity-note" d="M0 0Q-20 -19 -11 -28Q0 -40 11 -28Q20 -19 0 0Z" fill={color} stroke="#fff" strokeWidth="2"/></g>
      </>;
    }
  }
}

/** 楽譜の音を聴く操作のときだけ、短いフレーズを端末内で合成する。 */
async function playPhrase(pick: number) {
  const context = new AudioContext();
  try {
    await context.resume();
    const notes = [
      [392, 440, 494, 523, 392, 440, 494, 523],
      [392, 440, 494, 523, 392, 440],
      [392, 440, 494],
    ][pick]!;
    let time = context.currentTime;
    await new Promise<void>((resolve) => {
      notes.forEach((frequency, index) => {
        const duration = pick === 2 ? .38 : pick === 1 && index % 2 === 0 ? .24 : .13;
        const tone = context.createOscillator();
        const gain = context.createGain();
        tone.type = 'triangle';
        tone.frequency.value = frequency;
        gain.gain.setValueAtTime(0, time);
        gain.gain.linearRampToValueAtTime(.08, time + .025);
        gain.gain.linearRampToValueAtTime(0, time + duration);
        tone.connect(gain).connect(context.destination);
        if (index === notes.length - 1) tone.onended = () => resolve();
        tone.start(time);
        tone.stop(time + duration);
        time += duration + .035;
      });
    });
  } finally {
    await context.close();
  }
}

export function WorkActivity({ work }: { work: string }) {
  const activity = activities[work as keyof typeof activities];
  const [pick, setPick] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [audioError, setAudioError] = useState(false);
  if (!activity) return null;
  return <figure className="overflow-hidden border-b border-line bg-paper">
    <svg viewBox="0 0 360 140" className="mx-auto block max-h-52 w-full" role="img" aria-label={activity.title + '・' + activity.options[pick]}>
      <g key={pick}><ActivityPicture work={work} pick={pick} color={activity.colors[pick]!} /></g>
    </svg>
    <details className="border-t border-line px-4 text-sm">
      <summary className="cursor-pointer py-2 font-bold">{activity.title}で遊ぶ</summary>
      <div className="flex flex-wrap gap-2 pb-3">{activity.options.map((label,i) => <button type="button" key={label} aria-pressed={pick===i} onClick={() => setPick(i)} className="rounded-full border border-ink px-3 py-1.5 aria-pressed:bg-ink aria-pressed:text-white">{label}</button>)}</div>
      {work === 'br_youth_orchestra' && <div className="pb-3">
        <button type="button" className="rounded border border-line bg-white px-3 py-1" disabled={playing} onClick={async () => {
          setPlaying(true);
          setAudioError(false);
          try { await playPhrase(pick); }
          catch { setAudioError(true); }
          finally { setPlaying(false); }
        }}>{playing ? '再生中…' : '選んだ音型を聴く'}</button>
        {audioError && <p role="status">この端末では音を再生できませんでした。</p>}
      </div>}
    </details>
  </figure>;
}
