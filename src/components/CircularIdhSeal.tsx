export function CircularIdhSeal({ className = 'h-24 w-24' }: { className?: string }) {
  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      aria-label="IDH — Innovative Design Hub"
    >
      <svg
        viewBox="0 0 120 120"
        className="h-full w-full motion-safe:animate-[spin_28s_linear_infinite]"
        aria-hidden="true"
      >
        <defs>
          <path
            id="idh-seal-circle"
            d="M 60, 60 m -44, 0 a 44,44 0 1,1 88,0 a 44,44 0 1,1 -88,0"
          />
        </defs>
        <circle
          cx="60"
          cy="60"
          r="56"
          fill="rgba(8, 8, 8, 0.9)"
          stroke="rgba(184, 184, 181, 0.4)"
          strokeWidth="1"
        />
        <text
          fill="#F5F5F3"
          fontSize="8.6"
          fontWeight="600"
          letterSpacing="2.4"
        >
          <textPath href="#idh-seal-circle" startOffset="0%">
            IDH — INNOVATIVE DESIGN HUB ·
          </textPath>
        </text>
      </svg>
      <span className="absolute font-display text-xs font-extrabold tracking-wider text-white">
        IDH
      </span>
    </div>
  );
}
