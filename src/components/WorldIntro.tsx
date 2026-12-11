/** 「世界では？」の見出しの絵：ゆっくり回る地球と、紹介する国・地域の札。 */
export function WorldIntro({ regions }: { regions: string[] }) {
  return (
    <div className="flex flex-col items-center gap-3" aria-hidden="true">
      <svg viewBox="0 0 80 80" className="h-20 w-20">
        <defs>
          <clipPath id="globe-clip">
            <circle cx="40" cy="40" r="30" />
          </clipPath>
        </defs>
        <circle cx="40" cy="40" r="30" fill="#e3ecf5" stroke="#36597d" strokeWidth="2" />
        <g clipPath="url(#globe-clip)">
          <g className="globe-spin">
            {[0, 60].map((dx) => (
              <g key={dx} transform={`translate(${dx} 0)`}>
                <path d="M2 30c6-6 14-4 16 2s8 4 10 10-4 10-10 8-14 2-16-6z" fill="#8fc1a9" />
                <path d="M30 18c8-4 18 0 20 6s-6 6-10 4-12-4-10-10z" fill="#8fc1a9" />
                <path d="M38 46c6-2 12 2 12 8s-8 8-12 4-4-10 0-12z" fill="#8fc1a9" />
              </g>
            ))}
          </g>
        </g>
        <ellipse cx="40" cy="40" rx="12" ry="30" fill="none" stroke="#36597d" strokeOpacity=".35" />
        <path d="M10 40h60" stroke="#36597d" strokeOpacity=".35" />
      </svg>
      <ul className="flex flex-wrap justify-center gap-2">
        {regions.map((r, i) => (
          <li key={r} className="bubble-pop rounded-full bg-[#e6f2ec] px-3 py-1 text-xs font-bold text-[#2f6a45]" style={{ animationDelay: `${0.2 + i * 0.12}s` }}>
            {r}
          </li>
        ))}
      </ul>
    </div>
  );
}
