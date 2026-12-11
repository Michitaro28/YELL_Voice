import { Face, type Look } from '@/visual/Figure';

/** 吹き出しの話し手。null なら話し手を示さない吹き出しにする（誰のせりふか本文から決められないとき）。 */
export type Speaker = { name: string; hex: string; look: Look } | null;

/** 段落まるごとが「……」のせりふ。 */
const QUOTE = /^「[^「」]*」$/;

/**
 * 物語の文章。改行で段落に分け、▶ で始まる行は自分の選択として表示する。HTML は解釈しない。
 * bubbles を付けると、せりふだけの段落を吹き出しで出す（speaker があれば名前と顔も）。
 */
export function Story({
  text,
  stagger = false,
  baseDelay = 0,
  bubbles = false,
  speaker = null,
}: {
  text: string;
  stagger?: boolean;
  baseDelay?: number;
  bubbles?: boolean;
  speaker?: Speaker;
}) {
  const anim = (i: number) => (stagger ? { className: 'para-in', style: { animationDelay: `${baseDelay + i * 0.35}s` } } : {});
  return (
    <div className="prose-story">
      {text.split('\n\n').map((p, i) => {
        if (p.startsWith('▶ ')) {
          return (
            <p key={i} {...anim(i)} className={`font-bold text-accent ${stagger ? 'para-in' : ''}`}>
              <span className="sr-only">あなたの選択：</span>
              {p}
            </p>
          );
        }
        if (bubbles && QUOTE.test(p)) {
          return (
            <div key={i} {...anim(i)} className={`flex items-end gap-2 ${stagger ? 'para-in' : ''}`}>
              {speaker && <Face look={speaker.look} />}
              <div className="min-w-0">
                {speaker && (
                  <p className="mb-0.5 text-xs font-bold" style={{ color: speaker.hex }}>
                    {speaker.name}
                  </p>
                )}
                <p
                  className="speech rounded-2xl rounded-bl-sm border-2 bg-white px-4 py-2 text-[1.05rem] leading-relaxed"
                  style={{ borderColor: speaker?.hex ?? '#c9c2b8' }}
                >
                  {speaker && <span className="sr-only">{speaker.name}：</span>}
                  {p}
                </p>
              </div>
            </div>
          );
        }
        return (
          <p key={i} {...anim(i)}>
            {p}
          </p>
        );
      })}
    </div>
  );
}
