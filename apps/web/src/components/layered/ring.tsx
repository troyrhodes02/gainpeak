/**
 * The Balanced ring (GainPeak design.md §3.8, r3.js lines 24–26, 141–147): a
 * `surfaceStrong` track and a `brand` arc with round caps from 12 o'clock, at
 * its final value (so Reduce Motion needs nothing else), with no drop-shadow
 * (OD-15). At 0% a small `brand` dot marks the start, unless nothing is
 * measured yet. The centre is one line ("86%"), or a value over
 * a smaller sublabel ("0" over "of 12", the workout card's set ring); the
 * accessible name says it in words.
 */
export function Ring({
  value,
  label,
  sublabel,
  ariaLabel,
  size = 56,
  stroke = 4,
  unmeasured = false,
}: {
  /** 0–1. */
  value: number;
  label: string;
  /** A second, smaller line under the label ("of 12"). */
  sublabel?: string;
  ariaLabel: string;
  size?: number;
  stroke?: number;
  /**
   * Nothing measured yet (a goal with no performance): no value is announced,
   * so a screen reader never says "0 percent" (the "never 0%" rule).
   */
  unmeasured?: boolean;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.min(1, Math.max(0, value));
  return (
    <div
      role="progressbar"
      aria-label={ariaLabel}
      aria-valuemin={unmeasured ? undefined : 0}
      aria-valuemax={unmeasured ? undefined : 100}
      aria-valuenow={unmeasured ? undefined : Math.round(v * 100)}
      className="relative inline-grid shrink-0 place-items-center"
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        className="absolute inset-0 -rotate-90"
        aria-hidden
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          className="stroke-surface-strong"
        />
        {v === 0 && !unmeasured ? (
          <circle
            data-ring-start
            cx={size - stroke / 2}
            cy={size / 2}
            r={stroke / 2 + 0.5}
            className="fill-brand"
          />
        ) : null}
        {v > 0 ? (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${c} ${c}`}
            strokeDashoffset={c * (1 - v)}
            className="stroke-brand"
          />
        ) : null}
      </svg>
      {sublabel ? (
        <span className="grid justify-items-center leading-none tabular-nums">
          <span
            className="font-medium tracking-[-0.02em]"
            style={{
              fontSize: size >= 48 ? 17 : Math.max(13, Math.round(size * 0.3)),
            }}
          >
            {label}
          </span>
          <span
            className="mt-0.5 font-medium whitespace-nowrap text-text-secondary"
            style={{ fontSize: size >= 48 ? 12 : 11 }}
          >
            {sublabel}
          </span>
        </span>
      ) : (
        <span
          className="font-medium whitespace-nowrap tabular-nums"
          style={{ fontSize: Math.max(12, Math.round(size * 0.24)) }}
        >
          {label}
        </span>
      )}
    </div>
  );
}
