const orange = "var(--orange)";
const blue = "var(--blue)";
const paper = "var(--surface)";

const ad = (
  <>
    <rect x="4" y="10" width="28" height="23" rx="3" fill={paper} />
    <path d="M7 23l6-6 4 4 3-3 6 5Z" fill={blue} stroke="none" />
    <circle cx="23" cy="15" r="2" fill={orange} stroke="none" />
    <path d="M9 28h12" />
  </>
);

const artwork = {
  listings: (
    <>
      <path d="M9 9V7q0-2 2-2h23q2 0 2 2v19q0 2-2 2h-2" fill={blue} />
      {ad}
    </>
  ),
  sellers: (
    <>
      <path d="M7 15v18h26V15" />
      <path d="M23 33V22h6v11" fill={blue} />
      <path d="M11 22h8v6h-8z" fill={blue} stroke="none" />
      <path
        d="M4 14l4-8h24l4 8a4 4 0 0 1-8 0 4 4 0 0 1-8 0 4 4 0 0 1-8 0 4 4 0 0 1-8 0Z"
        fill={orange}
      />
      <path d="M12 14l2-8m6 8V6m8 8-2-8" />
    </>
  ),
  users: (
    <>
      <circle cx="27" cy="13" r="5" fill={orange} />
      <path d="M20 31v-3a8 8 0 0 1 16 0v3Z" fill={orange} />
      <circle cx="15" cy="12" r="6" fill={paper} />
      <path d="M4 33v-3a11 10 0 0 1 22 0v3Z" fill={blue} />
    </>
  ),
  promotions: (
    <>
      <path d="M11 23 7 36l7-3 4 4 3-12m8-2 4 13-7-3-4 4-3-12" fill={blue} />
      <circle cx="20" cy="16" r="13" fill={orange} />
      <path
        d="m20 7 2.7 5.7 6.3.9-4.5 4.5 1 6.2-5.5-3-5.5 3 1-6.2-4.5-4.5 6.3-.9Z"
        fill="var(--navy)"
        stroke="none"
      />
    </>
  ),
  active: (
    <>
      {ad}
      <circle cx="29" cy="28" r="9" fill={blue} />
      <path d="m25 28 3 3 5-6" stroke="white" strokeWidth="2.6" />
    </>
  ),
  pending: (
    <>
      {ad}
      <circle cx="29" cy="28" r="9" fill={orange} />
      <path d="M29 23v5l4 2" stroke="var(--navy)" />
    </>
  ),
  contacts: (
    <>
      <path
        d="M16 6h17q3 0 3 3v10q0 3-3 3h-6l-6 5v-5h-5q-3 0-3-3V9q0-3 3-3Z"
        fill={blue}
      />
      <path d="M19 12h11m-11 4h7" stroke="white" />
      <path
        d="m4 14 5-3 6 8-4 3q2 5 7 7l3-4 8 6-3 5C15 36 4 25 4 14Z"
        fill={orange}
      />
    </>
  ),
};

export function MetricIcon({ name }: { name: keyof typeof artwork }) {
  return (
    <svg
      className="metric-icon"
      aria-hidden="true"
      viewBox="0 0 40 40"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {artwork[name]}
    </svg>
  );
}
