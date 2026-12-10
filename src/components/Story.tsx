/** 物語の文章。改行で段落に分け、▶ で始まる行は自分の選択として表示する。HTML は解釈しない。 */
export function Story({ text }: { text: string }) {
  return (
    <div className="prose-story">
      {text.split('\n\n').map((p, i) =>
        p.startsWith('▶ ') ? (
          <p key={i} className="font-bold text-accent">
            <span className="sr-only">あなたの選択：</span>
            {p}
          </p>
        ) : (
          <p key={i}>{p}</p>
        ),
      )}
    </div>
  );
}
