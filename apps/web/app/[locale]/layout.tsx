import type { ReactNode } from "react";
import { dictionary, localeFor } from "../../lib/dictionaries";
import { Shell } from "../Shell";
import "./global.css";
export default async function Layout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const locale = localeFor((await params).locale);
  return (
    // Extensions such as TransOver add attributes to <html> before hydration.
    <html
      lang={locale}
      dir={locale === "ar" ? "rtl" : "ltr"}
      suppressHydrationWarning
    >
      <body>
        <Shell locale={locale} t={await dictionary(locale)}>
          {children}
        </Shell>
      </body>
    </html>
  );
}

export const metadata = {
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Short News" },
};
export const viewport = { themeColor: "#204bdf" };
