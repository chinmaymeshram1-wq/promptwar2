/** Small line icons for the sidebar (decorative; labels carry the meaning). */
const paths = {
  report: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6',
  deal: 'M4 17l5-5 4 4 7-7M15 9h5v5',
  rules: 'M6 3h12v18H6zM9 7h6M9 11h6M9 15h4',
  documents: 'M4 6h6l2 2h8v11H4z',
  method: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8v5M12 16h.01',
} as const;

export type IconName = keyof typeof paths;

export function Icon({ name }: { name: IconName }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={paths[name]} />
    </svg>
  );
}
