/** CarbonPassport mark: a white leaf inside a passport-stamp ring on a black tile, with a green status dot. */
export function Logo({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <rect width="64" height="64" rx="8" fill="#111111" />
      <circle
        cx="32"
        cy="32"
        r="20"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.55"
        strokeWidth="2"
        strokeDasharray="3.5 3"
      />
      <path d="M22 41c0-12 9-19 21-19 0 12-7 20-19 20z" fill="#ffffff" />
      <path d="M24.5 42c4-7 9-11 14.5-14" fill="none" stroke="#111111" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="50" cy="50" r="5" fill="#2fbf71" stroke="#111111" strokeWidth="2" />
    </svg>
  );
}
