import s from "./reader.module.css";

export function SourceLink({ url, label }: { url: string; label: string }) {
  return (
    <a
      className={s.sourceLink}
      href={url}
      target="_blank"
      rel="noopener noreferrer"
    >
      {label}
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M14 4h6v6m0-6L10 14m0-9H5a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-5" />
      </svg>
    </a>
  );
}
