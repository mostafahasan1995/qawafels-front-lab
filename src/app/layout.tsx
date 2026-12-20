import type { Metadata } from "next";
import "./globals.css";
import { HtmlLangDir } from "@/components/HtmlLangDir";
import { getLocale } from "next-intl/server";
import { cn } from "@/utlis";

export const metadata: Metadata = {
  title: "Qawafel",
  description: "منصة قوافل - مزادات الإبل",
  icons: {
    icon: "/favicon.svg?v=20260822",
    apple: "/logo.png",
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const lang = await getLocale();
  const isAr = lang === "ar";
  return (
    <html suppressHydrationWarning>
      <head>
        <link rel="icon" href="/favicon.svg?v=20260822" type="image/svg+xml" />
      </head>
      <body
        lang={isAr ? "ar" : "en"}
        dir={isAr ? "rtl" : "ltr"}
        className={cn("antialiased bg-bgClr", isAr ? "dir-rtl" : "dir-ltr")}
      >
        <HtmlLangDir />
        {children}
      </body>
    </html>
  );
}
