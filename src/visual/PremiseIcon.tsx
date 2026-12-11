import type { PremiseItem } from '@/engine/projection';

/** 前提カードの絵記号（装飾。意味は本文で伝える）。 */
export function PremiseIcon({ kind, color, size = 44 }: { kind: PremiseItem['icon']; color: string; size?: number }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden="true" className="shrink-0">
      <circle cx="20" cy="20" r="19" fill={color} opacity="0.14" />
      <g fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        {kind === 'family' && (
          <>
            <circle cx="15" cy="14" r="4" />
            <path d="M8 29c0-5 3-8 7-8s7 3 7 8" />
            <circle cx="26" cy="18" r="3" />
            <path d="M21 30c0-4 2-6 5-6s5 2 5 6" />
          </>
        )}
        {kind === 'town' && (
          <>
            <rect x="8" y="16" width="18" height="10" rx="3" />
            <path d="M8 21h18M12 16v-3h10v3" />
            <circle cx="12" cy="28" r="2" />
            <circle cx="22" cy="28" r="2" />
            <path d="M29 26h4M31 12v14" strokeDasharray="2 2" />
          </>
        )}
        {kind === 'day' && (
          <>
            <circle cx="20" cy="20" r="5" />
            <path d="M20 8v3M20 29v3M8 20h3M29 20h3M11.5 11.5l2 2M26.5 26.5l2 2M11.5 28.5l2-2M26.5 13.5l2-2" />
          </>
        )}
        {kind === 'night' && (
          <>
            <path d="M24 9a11 11 0 1 0 7 17A9 9 0 0 1 24 9z" />
            <path d="M12 11l.01 0M15 7l.01 0" strokeWidth="3" />
          </>
        )}
        {kind === 'money' && (
          <>
            <ellipse cx="20" cy="13" rx="8" ry="3" />
            <path d="M12 13v5c0 1.7 3.6 3 8 3s8-1.3 8-3v-5M12 18v5c0 1.7 3.6 3 8 3s8-1.3 8-3v-5M12 23v4c0 1.7 3.6 3 8 3s8-1.3 8-3v-4" />
          </>
        )}
        {kind === 'heart' && <path d="M20 30s-10-6-10-13a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3c0 7-10 13-10 13z" />}
        {kind === 'clock' && (
          <>
            <circle cx="20" cy="20" r="10" />
            <path d="M20 14v6l4 3" />
          </>
        )}
        {kind === 'hand' && (
          <>
            <path d="M8 22l6-6 5 2 4-3 9 7" />
            <path d="M14 16l-3 9 5 4 6-3 4 2" />
          </>
        )}
      </g>
    </svg>
  );
}

/** 錠前（選べないことの印）。 */
export function LockIcon({ size = 18, className = '', color = 'currentColor' }: { size?: number; className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 20 20" width={size} height={size} aria-hidden="true" className={`shrink-0 ${className}`}>
      <g fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round">
        <path d="M6.5 9V6.5a3.5 3.5 0 0 1 7 0V9" />
        <rect x="4" y="9" width="12" height="8.5" rx="1.8" fill={color} fillOpacity="0.12" />
        <path d="M10 12.5v2" />
      </g>
    </svg>
  );
}
