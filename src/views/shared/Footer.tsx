"use client";

import Link from "next/link";
import Image from "next/image";
import { useSession } from "@/auth/session-provider";
import { useTranslations } from "next-intl";
import type {
  FooterLink,
  GeneralSettingValue,
  GeneralSettingsMap,
} from "@/lib/api";
import { resolveSettingImageUrl } from "@/lib/settingsImage";
import { footerText, legalFooterText } from "@/lib/footer-settings";
import styles from "./Footer.module.css";
import FooterBrandLogo from "./FooterBrandLogo";

const linkFx =
  "transition-all duration-300 ease-in-out hover:font-bold hover:scale-[1.03] inline-block focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded";
const linkMuted = "text-[#442518]/85 " + linkFx;
const socialFx =
  "transition-all duration-300 ease-in-out hover:scale-[1.08] hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded-full";

const asImageUrl = (value: GeneralSettingValue | undefined) => {
  if (value === null || value === undefined) return undefined;
  if (typeof value === "string") return value;
  if (typeof value !== "object") return undefined;

  const maybe = value as { url?: unknown };
  if (typeof maybe.url === "string") return maybe.url;

  if (maybe.url && typeof maybe.url === "object") {
    const nested = maybe.url as { url?: unknown };
    if (typeof nested.url === "string") return nested.url;
  }

  return undefined;
};

const getNestedImageUrl = (value: unknown): string | undefined => {
  if (!value || typeof value !== "object") return undefined;
  const maybe = value as { url?: unknown; image?: unknown };

  const direct = asImageUrl(maybe as any);
  if (direct) return direct;

  if (maybe.image) {
    const nested = asImageUrl(maybe.image as any);
    if (nested) return nested;
  }

  return undefined;
};

export default function Footer({
  footerSettings,
  footerLinks,
}: {
  footerSettings?: GeneralSettingsMap;
  footerLinks?: FooterLink[];
}) {
  const session = useSession();
  const t = useTranslations("FOOTER");
  const safeFooterLinks = footerLinks ?? [];

  // Backend may return placeholder URLs (example.com) for the important-links
  // section. Normalize known entries to their real destinations instead of
  // sending users off-site to a dead placeholder.
  type NormalizedFooterLink =
    | { kind: "internal"; name: string; href: string }
    | { kind: "external"; name: string; href: string };

  const normalizedFooterLinks: NormalizedFooterLink[] = safeFooterLinks.map(
    (l) => {
      const url = typeof l.url === "string" ? l.url : "";
      const isPlaceholder = !url || /(^|\.)example\.com/i.test(url);

      if (/خصوصية|privacy/i.test(l.name)) {
        return { kind: "internal", name: l.name, href: "/privacy" };
      }
      if (/شروط|أحكام|احكام|terms/i.test(l.name)) {
        return { kind: "internal", name: l.name, href: "/term-conditions" };
      }
      if (/رسمي|official/i.test(l.name)) {
        return {
          kind: "external",
          name: l.name,
          href: isPlaceholder ? "https://qawafel.sa" : url,
        };
      }
      return {
        kind: "external",
        name: l.name,
        href: isPlaceholder ? "#" : url,
      };
    },
  );

  const getText = (key: string, fallback: string): string =>
    footerText(footerSettings, key, fallback);

  const getImg = (key: string, fallback: string): string =>
    asImageUrl(footerSettings?.[key]) ?? fallback;

  // Title (`ataya_title`) and address (`location`) default to the registered
  // business details until an admin changes them in the dashboard Footers screen.
  const title = legalFooterText(footerSettings, "ataya_title");
  const description = getText("ataya_description", t("description"));
  const location = legalFooterText(footerSettings, "location");
  const email = getText("email", "info@qawafel.sa");
  // The footer logo is owned by the dashboard's Footers screen, not App Settings.
  // That screen still stores it under the legacy `ataya_logo` key, which is what
  // GET /user/footer returns; `qawafel_logo` is kept in case the API renames it.
  const logoUrl =
    resolveSettingImageUrl(footerSettings?.ataya_logo) ??
    resolveSettingImageUrl(footerSettings?.qawafel_logo) ??
    "/logo-tight.png";

  const supportTitle = getText("support_help", t("support_title"));
  const importantLinksTitle = getText(
    "important_links",
    t("important_links_title"),
  );
  const followUs = getText("follow_us", t("follow_us"));

  const contactUs = getText("contact_us", t("contact"));
  const faqs = getText("faq", t("faqs"));
  const privacy = getText("privacy_policy", t("privacy"));
  const terms = getText("terms_conditions", t("terms"));

  const getSocialUrl = (key: string, fallback: string) => {
    const value = footerSettings?.[key];
    if (value && typeof value === "object") {
      const maybe = value as { value?: unknown };
      if (typeof maybe.value === "string") return maybe.value;
    }
    if (typeof value === "string") return value;
    // Legacy support for *_url keys
    return getText(`${key}_url`, fallback);
  };

  const getSocialLogo = (key: string, fallback: string) => {
    const value = footerSettings?.[key];
    const img = getNestedImageUrl(value);
    if (img) return img;
    // Legacy support for *_logo keys
    return getImg(`${key}_logo`, fallback);
  };

  const twitterUrl = getSocialUrl("twitter", "https://twitter.com/");
  const instagramUrl = getSocialUrl("instagram", "https://instagram.com/");
  const youtubeUrl = getSocialUrl("youtube", "https://youtube.com/");
  const facebookUrl = getSocialUrl("facebook", "https://facebook.com/");

  const appStoreUrl = getText("ios_app_url", "#");
  const googlePlayUrl = getText("android_app_url", "#");
  const starTechUrl = getText("startech_url", "https://sta.sa/");

  const twitterLogo = "/images/icons/x.png";
  const instagramLogo = "/images/icons/in.png";
  const youtubeLogo = "/images/icons/yot.png";
  const facebookLogo = "/images/icons/f.png";

  const copyright = ` © ${new Date().getFullYear()} ${title} — ${t("rights")}`;

  return (
    <footer className={styles.footer} role="contentinfo">
      {/* Native SVG viewport preserves the exact approved desert artwork. */}
      <svg
        className={styles.landscape}
        viewBox="0 805 1672 136"
        aria-hidden="true"
        focusable="false"
        preserveAspectRatio="xMidYMax slice"
      >
        <image
          href="/images/footer/approved-desert-scene.webp"
          width="1672"
          height="941"
        />
      </svg>
      <div
        className={`${styles.content} max-w-7xl mx-auto px-6 py-10 sm:py-12`}
      >
        {/*
          استخدمنا شبكة من عمودين على الموبايل بحيث:
          - القسم الأول (عن قوافل) يأخذ عرض العمودين كاملة.
          - قسما "الدعم الفني" و"الروابط المهمة" يظهران جنب بعض في نفس الصف.
          على الشاشات الكبيرة يرجع التخطيط الطبيعي بأربعة أعمدة.
        */}
        <div className="grid grid-cols-2 lg:grid-cols-4 items-start gap-10 text-sm">
          <div className="space-y-3 col-span-2 lg:col-span-1 max-sm:text-center ">
            <Link href="/" className={`${styles.brand} gap-3 group`}>
              <FooterBrandLogo
                src={logoUrl}
                alt={t("alt")}
                whiteArtwork={logoUrl !== "/logo-tight.png"}
                className="h-24 w-auto object-contain transition-all duration-300 ease-in-out group-hover:scale-[1.02]"
              />
              <span className="font-extrabold text-[#442518]">{title}</span>
            </Link>
            <p className="text-[#442518]/85">{description}</p>
            <p className="text-[#442518]/85">{location}</p>
            <a href={`mailto:${email}`} className={`text-[#442518] ${linkFx}`}>
              {email}
            </a>
          </div>

          <nav aria-label={supportTitle ?? t("support_title")}>
            <h4
              className={`${styles.heading} text-base font-bold text-[#442518] text-center`}
            >
              {supportTitle}
            </h4>
            <ul className="space-y-2 text-center">
              <li>
                <Link href="/contact" className={linkMuted}>
                  {contactUs}
                </Link>
              </li>
              <li>
                <Link href="/faqs" className={linkMuted}>
                  {faqs}
                </Link>
              </li>
              <li>
                <Link href="/privacy" className={linkMuted}>
                  {privacy}
                </Link>
              </li>
              <li>
                <Link href="/term-conditions" className={linkMuted}>
                  {terms}
                </Link>
              </li>
            </ul>
          </nav>

          <nav aria-label={importantLinksTitle ?? t("important_links_title")}>
            <h4
              className={`${styles.heading} text-base font-bold text-[#442518] text-center`}
            >
              {importantLinksTitle}
            </h4>
            <ul className="space-y-2 text-center">
              {normalizedFooterLinks.map((l, idx) => (
                <li key={`${l.kind}-${l.href}-${idx}`}>
                  {l.kind === "internal" ? (
                    <Link href={l.href} className={linkMuted}>
                      {l.name}
                    </Link>
                  ) : (
                    <a
                      href={l.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={linkMuted}
                    >
                      {l.name}
                    </a>
                  )}
                </li>
              ))}
              {session && (
                <li>
                  <Link href="/dashboard" className={linkMuted}>
                    {t("dashboard")}
                  </Link>
                </li>
              )}
            </ul>
          </nav>

          <div className="text-center col-span-2 lg:col-span-1">
            <h4
              className={`${styles.heading} text-base font-bold text-[#442518] text-center`}
            >
              {followUs}
            </h4>
            <div className="flex gap-3 justify-center">
              <a
                href={twitterUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Twitter / X"
                className={socialFx}
              >
                <img
                  src={twitterLogo}
                  alt="Twitter"
                  width={36}
                  height={36}
                  className={`${styles.monochrome} rounded-full`}
                />
              </a>

              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className={socialFx}
              >
                <img
                  src={instagramLogo}
                  alt="Instagram"
                  width={36}
                  height={36}
                  className={`${styles.monochrome} rounded-full object-cover`}
                />
              </a>

              <a
                href={youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube"
                className={socialFx}
              >
                <img
                  src={youtubeLogo}
                  alt="YouTube"
                  width={36}
                  height={36}
                  className={`${styles.monochrome} rounded-full`}
                />
              </a>

              <a
                href={facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className={socialFx}
              >
                <img
                  src={facebookLogo}
                  alt="Facebook"
                  width={36}
                  height={36}
                  className={`${styles.monochrome} rounded-full`}
                />
              </a>
            </div>

            <div className="mt-5">
              <p className="text-sm mb-3 font-bold text-center text-[#442518]">
                {getText("download_app_text", t("download_app_text"))}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <a
                  href={appStoreUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center font-bold transition-all duration-300 ease-in-out hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded"
                  aria-label={t("app_store_aria_label")}
                >
                  <Image
                    src="/images/icons/apple.png"
                    alt={t("app_store_label")}
                    width={177}
                    height={56}
                    className={`${styles.monochrome} h-12 w-auto max-w-full object-contain`}
                  />
                </a>

                <a
                  href={googlePlayUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center transition-all duration-300 ease-in-out hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded"
                  aria-label={t("google_play_aria_label")}
                >
                  <Image
                    src="/images/icons/google.png"
                    alt={t("google_play_label")}
                    width={183}
                    height={56}
                    className={`${styles.monochrome} h-12 w-auto max-w-full object-contain`}
                  />
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 flex justify-between border-t border-[#b88b5a]/40 max-md:flex-col text-[#442518]/80 text-center text-xs">
          {copyright}
          <a
            href={starTechUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="md:mt-[-12px] mt-0 flex items-end justify-center gap-3 font-bold  text-[#442518] px-4 py-3 transition-all duration-300 ease-in-out hover:bg-[#b88b5a]/10"
            aria-label={t("development_aria_label")}
          >
            <span className="text-md text-[#442518] font-bold">
              {t("development_label")}
            </span>
            <Image
              src="/images/footer/starstech-gold.png"
              alt="Stars Tech"
              width={600}
              height={212}
              className="h-10 w-auto"
            />
          </a>
        </div>
      </div>
    </footer>
  );
}
