"use client";

import Link from "next/link";
import Image from "next/image";
import { createPortal } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import { useAtom } from "jotai";
import { useEffect, useRef, useState } from "react";
import { BaseModal } from "@/components/modal";
import { useLocale, useTranslations } from "next-intl";
import DynamicButton from "@/components/button";
import LoginModal from "./loginModal";
import { loginModalAtom } from "@/components/state/loginAtom";
import { Menu, X, ChevronLeft, ChevronDown, LogOut } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useSession, useSessionActions } from "@/auth/session-provider";
import { logout } from "@/actions/auth/logout";
import { useAppToast } from "@/app/[lang]/providers";
import NotificationDropdown from "@/components/NotificationDropdown";
import { useGeneralSettings } from "@/lib/clientQueries";
import { LOGO_KEYS, settingImageUrlOr } from "@/lib/settingsImage";
import { LangDropdown } from "@/components/languages-dropdown";

const Navbar = () => {
  const toast = useAppToast();
  const pathname = usePathname();
  const router = useRouter();
  const [loginOpen, setLoginOpen] = useAtom(loginModalAtom);
  const [hoveredMenu, setHoveredMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSubmenu, setMobileSubmenu] = useState<string | null>(null);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const t = useTranslations("NAVBAR");
  const lang = useLocale();
  const isRtl = (lang || "").toLowerCase().startsWith("ar");
  const session = useSession();
  const { clearSession } = useSessionActions();
  const { data: settings, isLoading } = useGeneralSettings();
  // The header logo is the dashboard's "main logo" setting. ContentRealtimeBridge
  // invalidates this query on save, so a logo change lands without a reload.
  const mainLogo = settingImageUrlOr(
    (settings as any)?.[LOGO_KEYS.main],
    "/logo.png",
  );

  const isDashboard = pathname.includes("/dashboard");

  const allowDashboardExitRef = useRef(false);

  useEffect(() => {
    if (!isDashboard) return;

    // Create a guard history entry so the first Back click triggers popstate.
    try {
      window.history.pushState(null, "", window.location.href);
    } catch {
      // ignore
    }

    const handlePopState = () => {
      if (allowDashboardExitRef.current) return;

      const nextPath = window.location.pathname;
      if (!nextPath.includes("/dashboard")) {
        try {
          window.history.pushState(null, "", "/dashboard");
        } catch {
          // ignore
        }
        router.replace("/dashboard");
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [isDashboard, router]);

  const isHomePage = pathname === "/" || pathname === `/${lang}`;

  const normalizedPathname = (() => {
    if (!pathname) return "/";
    const langPrefix = `/${lang}`;
    if (pathname === langPrefix) return "/";
    if (pathname.startsWith(`${langPrefix}/`))
      return pathname.slice(langPrefix.length);
    return pathname;
  })();

  const isServicesRoute = normalizedPathname.startsWith("/services");

  const isLinkActive = (href?: string) => {
    if (!href) return false;
    if (href === "/") return normalizedPathname === "/";
    return (
      normalizedPathname === href || normalizedPathname.startsWith(`${href}/`)
    );
  };

  useEffect(() => {
    setMobileOpen(false);
    setMobileSubmenu(null);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileOpen]);

  const handleScroll = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const handleLogout = async () => {
    clearSession();
    try {
      const res = await logout();
      if (res === true) {
        toast.success(t("logout_success"));
        localStorage.removeItem("qawafel_logged_in");
        // Always send the user to the localized home page after logout
        allowDashboardExitRef.current = true;
        setLogoutConfirmOpen(false);
        router.push(`/${lang}`);
      } else {
        toast.error(t("logout_failed"));
      }
    } catch (err) {
      console.error("❌ Logout error:", err);
      toast.error(t("logout_error"));
    }
  };

  const servicesSubmenu = [
    ...(settings?.medical_service_web_enabled !== false
      ? [{ href: "/services/medical", label: t("medical_services") }]
      : []),
    ...(settings?.transport_service_web_enabled !== false
      ? [{ href: "/services/transport", label: t("transport_services") }]
      : []),
    ...(settings?.product_web_enabled !== false
      ? [{ href: "/services/products", label: t("animal_products") }]
      : []),
  ];

  const navLinks = [
    { href: "/", label: t("home") },
    ...(settings?.individual_auctions_web_enabled !== false
      ? [{ href: "/camels/auctions", label: t("individual_auctions") }]
      : []),
    {
      href: "/annual-auctions",
      label: t("annual_auctions"),
    },
    ...(servicesSubmenu.length > 0
      ? [
          {
            scrollTo: "services",
            label: t("services"),
            submenu: servicesSubmenu,
          },
        ]
      : []),
    { href: "/contact", label: t("contact_us") },
    ...(session ? [{ href: "/dashboard", label: t("dashboard") }] : []),
  ];

  const logoutTriggerBaseClass =
    "btn-shine-effect relative overflow-hidden border border-[#dc4d4d] bg-[linear-gradient(135deg,#ef4444_0%,#dc2626_55%,#b91c1c_100%)] text-white shadow-[0_20px_40px_-24px_rgba(220,38,38,0.62)] transition-all hover:-translate-y-0.5 hover:border-[#c93535] hover:shadow-[0_24px_46px_-22px_rgba(220,38,38,0.78)]";
  const logoutTriggerDesktopClass = `${logoutTriggerBaseClass} hidden md:flex rounded-2xl px-4 py-2.5 font-semibold`;
  const logoutTriggerDashboardClass = `${logoutTriggerBaseClass} rounded-2xl px-4 py-2.5 font-semibold`;
  const logoutTriggerMobileClass = `${logoutTriggerBaseClass} w-full rounded-2xl py-3 font-semibold`;
  const logoutIconShellClass =
    "inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-white/12 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-sm";
  const logoutCancelClass =
    "flex-1 rounded-2xl border border-[#d7e2db] bg-[linear-gradient(135deg,#ffffff_0%,#eff6f1_100%)] text-[#442518] shadow-[0_12px_24px_-22px_rgba(15,81,50,0.45)] hover:-translate-y-0.5 hover:border-[#442518]/25 hover:bg-[#f8fbf8]";
  const logoutConfirmClass =
    "flex-1 rounded-2xl border border-[#dc4d4d] bg-[linear-gradient(135deg,#ef4444_0%,#dc2626_55%,#b91c1c_100%)] text-white shadow-[0_20px_36px_-24px_rgba(220,38,38,0.68)] hover:-translate-y-0.5 hover:border-[#c93535] hover:text-white";
  const logoutModal = (
    <BaseModal
      isOpen={logoutConfirmOpen}
      contentClassName="w-full max-w-[430px] h-fit rounded-[28px] border border-[#e5ece8] bg-[linear-gradient(180deg,#ffffff_0%,#f8fbf9_100%)] shadow-[0_32px_70px_-38px_rgba(15,81,50,0.35)]"
      onClose={() => setLogoutConfirmOpen(false)}
      placement="center"
      title={t("logout")}
    >
      <div className="space-y-5" dir={isRtl ? "rtl" : "ltr"}>
        <div
          className={`flex items-center gap-3 ${
            isRtl ? "text-right" : "text-left"
          }`}
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#fecaca] bg-[linear-gradient(135deg,#fff5f5_0%,#fee2e2_100%)] text-[#dc2626] shadow-[0_18px_30px_-24px_rgba(220,38,38,0.45)]">
            <LogOut className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <p className="text-base font-extrabold text-[#123B28]">
              {t("logout")}
            </p>
            <p className="text-xs text-slate-500">
              {isRtl
                ? "سيتم إنهاء جلستك الحالية والعودة إلى الواجهة الرئيسية."
                : "Your current session will end and you will return to the main page."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <DynamicButton
            variant="bordered"
            radius="lg"
            className={logoutCancelClass}
            onClick={() => setLogoutConfirmOpen(false)}
          >
            {t("cancel")}
          </DynamicButton>
          <DynamicButton
            radius="lg"
            startContent={<LogOut className="h-4 w-4" />}
            className={logoutConfirmClass}
            onClick={async () => {
              await handleLogout();
              setLogoutConfirmOpen(false);
            }}
          >
            {t("confirm")}
          </DynamicButton>
        </div>
      </div>
    </BaseModal>
  );

  if (isDashboard) {
    return (
      <>
        <div className="h-28" />
        <header className="fixed top-0 inset-x-0 z-50 bg-white shadow-sm transition-all duration-300 ease-in-out transform hover:scale-105 hover:shadow-lg">
          <div className="max-w-7xl mx-auto flex items-center justify-between px-4 py-1 ">
            <Link
              href="/"
              onClick={() => {
                allowDashboardExitRef.current = true;
              }}
              className="flex items-center"
            >
              <Image
                src={mainLogo}
                alt={t("app_name")}
                width={320}
                height={80}
                className="h-20 w-auto object-contain transition-transform duration-300 hover:scale-110"
                priority
                unoptimized
              />
            </Link>

            <div className="flex items-center gap-3">
              <NotificationDropdown />

              <LangDropdown />

              {session && (
                <DynamicButton
                  onClick={() => setLogoutConfirmOpen(true)}
                  startContent={
                    <span className={logoutIconShellClass}>
                      <LogOut className="h-4 w-4" />
                    </span>
                  }
                  className={logoutTriggerDashboardClass}
                >
                  {t("logout")}
                </DynamicButton>
              )}
            </div>
          </div>

          {logoutModal}
        </header>
      </>
    );
  }

  return (
    <header className="qawafil-navbar sticky top-0 z-50 border-b border-[#8b5e3c]/15 bg-[#fffdf9]/90 backdrop-blur-xl">
      <div className="mx-auto flex min-h-[76px] max-w-[1440px] items-center justify-between gap-4 px-4 md:px-6 lg:px-8">
        <Link
          href="/"
          className="group relative z-10 flex shrink-0 items-center py-2"
        >
          {isLoading ? (
            <div className="h-16 w-64 animate-pulse rounded bg-slate-200" />
          ) : (
            <Image
              src={mainLogo}
              alt={t("app_name")}
              width={256}
              height={64}
              className="h-16 w-auto object-contain transition-transform duration-500 ease-out group-hover:scale-[1.04]"
              priority
              unoptimized
            />
          )}
        </Link>

        <motion.nav
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="qawafil-navlinks relative hidden items-center gap-0.5 rounded-2xl border border-[#8b5e3c]/12 bg-white/75 p-1.5 shadow-[0_14px_40px_-28px_rgba(92,55,31,0.55)] lg:flex"
        >
          {navLinks.map(({ href, label, submenu, scrollTo }, index) => {
            const active = scrollTo
              ? isServicesRoute
              : isLinkActive(href) ||
                Boolean(submenu?.some((item) => isLinkActive(item.href)));

            return (
            <motion.div
              key={label}
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.04 * index, duration: 0.35 }}
              className="group relative"
              onMouseEnter={() => submenu && setHoveredMenu(label)}
              onMouseLeave={() => submenu && setHoveredMenu(null)}
            >
              {scrollTo || submenu ? (
                // A dropdown menu opens on click instead of navigating; the user picks a page from it.
                <button
                  type="button"
                  aria-haspopup={submenu ? "menu" : undefined}
                  aria-expanded={submenu ? hoveredMenu === label : undefined}
                  onClick={() =>
                    scrollTo ? handleScroll(scrollTo) : setHoveredMenu(label)
                  }
                  className={`qawafil-nav-link flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-semibold ${
                    active ? "active text-[#6f452b]" : "text-[#4a4039]"
                  }`}
                >
                  {label}
                  {submenu && (
                    <ChevronDown className="h-3.5 w-3.5 transition-transform duration-300 group-hover:rotate-180" />
                  )}
                </button>
              ) : (
                <Link
                  href={href || "#"}
                  className={`qawafil-nav-link flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-semibold ${
                    active ? "active text-[#6f452b]" : "text-[#4a4039]"
                  }`}
                >
                  {label}
                </Link>
              )}

              <AnimatePresence>
                {submenu && hoveredMenu === label && (
                  <motion.div
                    initial={{ opacity: 0, y: 12, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.98 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className={`qawafil-dropdown absolute top-[calc(100%+10px)] w-56 overflow-hidden rounded-2xl border border-[#8b5e3c]/15 bg-[#fffdf9]/98 p-2 shadow-[0_24px_60px_-28px_rgba(76,43,24,0.55)] backdrop-blur-xl ${
                      isRtl ? "right-0" : "left-0"
                    }`}
                  >
                    <div className="absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-[#8b5e3c]/55 to-transparent" />
                    {submenu.map((subItem, subIndex) => (
                      <motion.div
                        key={subItem.href}
                        initial={{ opacity: 0, x: isRtl ? 8 : -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: subIndex * 0.045 }}
                      >
                        <Link
                          href={subItem.href}
                          className={`qawafil-dropdown-item block rounded-xl px-4 py-3 text-sm font-medium transition-colors ${
                            isLinkActive(subItem.href)
                              ? "is-active"
                              : "text-[#54473e]"
                          }`}
                        >
                          {subItem.label}
                        </Link>
                      </motion.div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )})}
        </motion.nav>

        <div className="flex items-center gap-3" dir="ltr">
          <motion.button
            whileTap={{ scale: 0.92 }}
            className="rounded-xl border border-[#8b5e3c]/20 bg-[#8b5e3c]/[0.06] p-2.5 text-[#7a4d30] transition-colors hover:bg-[#8b5e3c]/10 lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label={t("menu")}
          >
            <Menu className="h-5 w-5" />
          </motion.button>

          {session ? (
            <DynamicButton
              onClick={() => setLogoutConfirmOpen(true)}
              startContent={
                <span className={logoutIconShellClass}>
                  <LogOut className="h-4 w-4" />
                </span>
              }
              className={logoutTriggerDesktopClass}
            >
              {t("logout")}
            </DynamicButton>
          ) : (
            <DynamicButton
              onClick={() => setLoginOpen(true)}
              className="btn-shine-effect relative hidden items-center justify-center rounded-xl bg-[linear-gradient(135deg,#9b6a47_0%,#75462c_100%)] px-5 py-2 text-white shadow-[0_12px_28px_-16px_rgba(117,70,44,0.8)] transition-all hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-16px_rgba(117,70,44,0.9)] md:flex"
            >
              {t("login")}
            </DynamicButton>
          )}

          <LangDropdown />

          <NotificationDropdown />
        </div>
      </div>

      {logoutModal}

      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
        {mobileOpen && (
          <>
            {/* Backdrop with fade animation */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="fixed inset-0 z-40 bg-[#2f1d12]/45 backdrop-blur-sm"
              onClick={() => setMobileOpen(false)}
            />

            {/* Sidebar with slide animation */}
            <motion.aside
              initial={{ x: isRtl ? "100%" : "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: isRtl ? "100%" : "-100%" }}
              transition={{ type: "spring", damping: 34, stiffness: 320 }}
              className={`fixed top-0 z-50 flex h-full w-[min(88vw,360px)] flex-col overflow-hidden bg-[#fffdf9] shadow-2xl ${
                isRtl ? "right-0" : "left-0"
              }`}
              dir={isRtl ? "rtl" : "ltr"}
            >
              <div className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-[#8b5e3c]/10 blur-3xl" />
              {/* Header */}
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1, duration: 0.3 }}
                className="relative flex items-center justify-between border-b border-[#8b5e3c]/12 px-6 py-5"
              >
                <h3 className="text-lg font-bold text-[#6f452b]">
                  {t("menu")}
                </h3>
                <motion.button
                  whileHover={{ scale: 1.06, rotate: 90 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-full border border-[#8b5e3c]/15 bg-white/80 p-2 transition-colors hover:bg-[#8b5e3c]/10"
                >
                  <X className="h-5 w-5 text-[#6f452b]" />
                </motion.button>
              </motion.div>

              {/* Navigation with staggered animations */}
              <nav className="relative flex-1 overflow-y-auto overscroll-contain px-3 py-4">
                <motion.div
                  initial="hidden"
                  animate="visible"
                  variants={{
                    hidden: {},
                    visible: {
                      transition: {
                        staggerChildren: 0.05,
                        delayChildren: 0.15,
                      },
                    },
                  }}
                  className="flex flex-col"
                >
                  {navLinks.map(({ href, label, submenu, scrollTo }, index) => {
                    const active = scrollTo
                      ? isServicesRoute
                      : isLinkActive(href) ||
                        Boolean(
                          submenu?.some((item) => isLinkActive(item.href)),
                        );

                    return (
                    <motion.div
                      key={label}
                      variants={{
                        hidden: { opacity: 0, x: 30 },
                        visible: {
                          opacity: 1,
                          x: 0,
                          transition: { duration: 0.3 },
                        },
                      }}
                      className="mb-1 flex flex-col"
                    >
                      {scrollTo || submenu ? (
                        <motion.button
                          whileTap={{
                            scale: 0.98,
                            backgroundColor: "rgba(139, 94, 60, 0.08)",
                          }}
                          onClick={() => {
                            if (submenu) {
                              setMobileSubmenu(
                                mobileSubmenu === label ? null : label,
                              );
                            } else if (scrollTo) {
                              handleScroll(scrollTo);
                              setMobileOpen(false);
                            }
                          }}
                          className={`flex items-center justify-between rounded-xl px-4 py-3.5 text-sm font-semibold transition-colors ${
                            active
                              ? "bg-[#8b5e3c]/10 text-[#6f452b]"
                              : "text-[#493d35] hover:bg-[#8b5e3c]/[0.06]"
                          }`}
                        >
                          <span>{label}</span>
                          {submenu ? (
                            <ChevronDown
                              className={`h-4 w-4 text-[#8b5e3c] transition-transform duration-300 ${
                                mobileSubmenu === label ? "rotate-180" : ""
                              }`}
                            />
                          ) : (
                            <ChevronLeft className="h-4 w-4 text-[#8b5e3c]/55" />
                          )}
                        </motion.button>
                      ) : (
                        <Link
                          href={href || "#"}
                          onClick={() => setMobileOpen(false)}
                        >
                          <motion.div
                            whileTap={{
                              scale: 0.98,
                              backgroundColor: "rgba(139, 94, 60, 0.08)",
                            }}
                            className={`flex items-center justify-between rounded-xl px-4 py-3.5 text-sm font-semibold transition-colors ${
                              active
                                ? "bg-[#8b5e3c]/10 text-[#6f452b]"
                                : "text-[#493d35] hover:bg-[#8b5e3c]/[0.06]"
                            }`}
                          >
                            <span>{label}</span>
                            <ChevronLeft className="w-4 h-4 text-gray-400" />
                          </motion.div>
                        </Link>
                      )}

                      {/* Submenu with nested animation */}
                      <AnimatePresence initial={false}>
                      {submenu && mobileSubmenu === label && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden"
                        >
                          <div className="mx-3 my-1 border-s border-[#8b5e3c]/20 ps-2">
                          {submenu.map((subItem) => (
                            <Link
                              key={subItem.href}
                              href={subItem.href}
                              onClick={() => setMobileOpen(false)}
                            >
                              <motion.div
                                whileTap={{ scale: 0.98 }}
                                className={`rounded-lg px-4 py-2.5 text-[13px] transition-colors ${
                                  isLinkActive(subItem.href)
                                    ? "bg-[#8b5e3c]/10 font-semibold text-[#6f452b]"
                                    : "text-[#75685f] hover:bg-[#8b5e3c]/[0.06] hover:text-[#6f452b]"
                                }`}
                              >
                                {subItem.label}
                              </motion.div>
                            </Link>
                          ))}
                          </div>
                        </motion.div>
                      )}
                      </AnimatePresence>
                    </motion.div>
                  )})}
                </motion.div>
              </nav>

              {/* Footer with slide up animation */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.3 }}
                className="relative border-t border-[#8b5e3c]/12 bg-[#fbf5ee]/65 p-4"
              >
                {session ? (
                  <motion.div whileTap={{ scale: 0.98 }}>
                    <DynamicButton
                      onClick={() => {
                        setMobileOpen(false);
                        setLogoutConfirmOpen(true);
                      }}
                      startContent={
                        <span className={logoutIconShellClass}>
                          <LogOut className="h-4 w-4" />
                        </span>
                      }
                      className={logoutTriggerMobileClass}
                    >
                      {t("logout")}
                    </DynamicButton>
                  </motion.div>
                ) : (
                  <motion.div whileTap={{ scale: 0.98 }}>
                    <DynamicButton
                      onClick={() => {
                        setMobileOpen(false);
                        setLoginOpen(true);
                      }}
                      className="w-full rounded-xl bg-[linear-gradient(135deg,#9b6a47_0%,#75462c_100%)] py-3 font-semibold text-white shadow-md"
                    >
                      {t("login")}
                    </DynamicButton>
                  </motion.div>
                )}
              </motion.div>
            </motion.aside>
          </>
        )}
          </AnimatePresence>,
          document.body,
        )}
    </header>
  );
};

export default Navbar;

