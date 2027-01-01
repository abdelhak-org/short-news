const paths = {
  refresh: "M21 5v6h-6M3 19v-6h6M21 11a9 9 0 0 0-16-5m-2 7a9 9 0 0 0 16 5",
  home: "M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-8H9v8H4a1 1 0 0 1-1-1Z",
  explore:
    "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0Zm-6-4-2.5 5.5L8 16l2.5-5.5Z",
  saved: "M6 3h12a1 1 0 0 1 1 1v17l-7-5-7 5V4a1 1 0 0 1 1-1Z",
  settings:
    "M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Zm7 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z",
  error: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 7v6m0 4v-.25",
  offline:
    "m3 3 18 18M2 9a16 16 0 0 1 5-3m4-1a16 16 0 0 1 11 4M5 13a11 11 0 0 1 6-3m5 1 3 2M8 17a6 6 0 0 1 8 0m-4 3h.1",
};

export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
