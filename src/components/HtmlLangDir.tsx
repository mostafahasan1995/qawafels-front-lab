"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Keeps <html> lang/dir (and helper classes) in sync with the current
 * pathname's leading locale segment (e.g. /ar, /en).
 *
 * Note: This runs outside of NextIntlClientProvider (from app/layout.tsx),
 * so we intentionally avoid using next-intl hooks here.
 */
export function HtmlLangDir() {
  const pathname = usePathname();

  useEffect(() => {
    const raw = pathname || "/";
    const firstSegment = raw.split("/").filter(Boolean)[0]?.toLowerCase() || "";

    const lang =
      firstSegment === "en" || firstSegment.startsWith("en") ? "en" : "ar";
    const dir = lang === "ar" ? "rtl" : "ltr";

    const root = document.documentElement;
    root.lang = lang;
    root.dir = dir;

    root.classList.remove("dir-rtl", "dir-ltr");
    root.classList.add(dir === "rtl" ? "dir-rtl" : "dir-ltr");
  }, [pathname]);

  return null;
}
