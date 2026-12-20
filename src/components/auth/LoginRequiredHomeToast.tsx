"use client";

import { Suspense, useEffect } from "react";
import { useSearchParams, usePathname, useRouter } from "next/navigation";
import { useAppToast } from "@/app/[lang]/providers";
import { useTranslations } from "next-intl";

const FLASH_KEY = "ataya_login_required_toast";

function LoginRequiredHomeToastInner() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const toast = useAppToast();
  const t = useTranslations("TOAST");

  useEffect(() => {
    if (searchParams.get("loginRequired") !== "1") return;
    if (typeof window === "undefined") return;
    if (sessionStorage.getItem(FLASH_KEY)) return;
    sessionStorage.setItem(FLASH_KEY, "1");
    toast.warning(t("login_required"));
    const next = new URLSearchParams(searchParams.toString());
    next.delete("loginRequired");
    const q = next.toString();
    router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false });
    window.setTimeout(() => sessionStorage.removeItem(FLASH_KEY), 800);
  }, [searchParams, pathname, router, toast, t]);

  return null;
}

export default function LoginRequiredHomeToast() {
  return (
    <Suspense fallback={null}>
      <LoginRequiredHomeToastInner />
    </Suspense>
  );
}
