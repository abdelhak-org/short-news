import type { ReactNode } from "react";
import "../[locale]/global.css";
export const metadata = { title: "Short News", robots: { index: false } };
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
