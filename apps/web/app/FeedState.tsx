import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "./Icon";
import s from "./reader.module.css";

export function FeedSkeleton({ label }: { label: string }) {
  return (
    <div role="status" className={s.loading}>
      <span>{label}</span>
      <div aria-hidden="true" className={s.grid}>
        <div>
          <div className={s.placeholder} />
          <div className={s.placeholder} />
        </div>
        <div className={s.outline} />
      </div>
    </div>
  );
}

export function FeedMessage({
  icon,
  message,
  children,
}: {
  icon: "saved" | "explore" | "error" | "offline";
  message: string;
  children?: ReactNode;
}) {
  return (
    <div role={icon === "error" ? "alert" : "status"} className={s.message}>
      <Icon name={icon} />
      <p>{message}</p>
      {children}
    </div>
  );
}

export function EmptyFeed({
  saved = false,
  message,
  action,
  href,
}: {
  saved?: boolean;
  message: string;
  action: string;
  href: string;
}) {
  return (
    <FeedMessage icon={saved ? "saved" : "explore"} message={message}>
      <Link href={href}>{action}</Link>
    </FeedMessage>
  );
}
