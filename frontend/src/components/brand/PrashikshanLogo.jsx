export function PrashikshanMark({
  accentColor = "#2457D6",
  detailColor = "var(--color-brand-accent, #D97706)",
  inkColor = "#182230",
  size = 28,
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        x="2"
        y="2"
        width="28"
        height="28"
        rx="6"
        stroke={inkColor}
        strokeWidth="2"
      />
      <path
        d="M9 22V10H15.5C18.2614 10 20.5 12.0147 20.5 14.5C20.5 16.9853 18.2614 19 15.5 19H12"
        stroke={inkColor}
        strokeWidth="2.2"
        strokeLinecap="square"
      />
      <path
        d="M17 19L23 23"
        stroke={accentColor}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="22.5" cy="11.5" r="2.2" fill={detailColor} />
    </svg>
  );
}

export function PrashikshanLogo({
  accentColor = "#2457D6",
  inkColor = "#182230",
  subtitle,
  subtitleColor = "#475569",
  size = 28,
}) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <PrashikshanMark
        accentColor={accentColor}
        inkColor={inkColor}
        size={size}
      />
      <span className="flex flex-col leading-none">
        <span
          className="font-display text-[17px] font-bold tracking-[-0.02em]"
          style={{ color: inkColor }}
        >
          Prashikshan
        </span>
        {subtitle ? (
          <span
            className="mt-0.5 text-[11px] font-medium"
            style={{ color: subtitleColor }}
          >
            {subtitle}
          </span>
        ) : null}
      </span>
    </span>
  );
}
