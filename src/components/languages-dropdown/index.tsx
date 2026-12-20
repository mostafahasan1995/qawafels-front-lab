"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { useParams } from "next/navigation";
import { Locale, useLocale } from "next-intl";
import { useState, useTransition } from "react";
import { Check, ChevronDownIcon, Loader2 } from "lucide-react";
import { useRouter, usePathname } from "@/i18n/navigation";
import { cn } from "@/utlis";
import { motion } from "framer-motion";

export const LangDropdown = () => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();
  const params = useParams();
  const locale = useLocale();
  const options: Array<{
    value: Locale;
    label: string;
    flag: string;
    code: string;
  }> = [
    {
      value: "ar",
      label: "العربية",
      flag: "🇸🇦",
      code: "AR",
    },
    {
      value: "en",
      label: "English",
      flag: "🇬🇧",
      code: "EN",
    },
  ];

  const active = options.find((option) => option.value === locale) || options[1];
  const dropdownVariants = {
    closed: {
      opacity: 0,
      y: -8,
      scale: 0.96,
      transition: { duration: 0.14, ease: [0.4, 0, 1, 1] as const },
    },
    open: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        duration: 0.2,
        ease: [0.16, 1, 0.3, 1] as const,
        when: "beforeChildren" as const,
        staggerChildren: 0.03,
      },
    },
  };
  const itemVariants = {
    closed: { opacity: 0, x: -6, transition: { duration: 0.12 } },
    open: { opacity: 1, x: 0, transition: { duration: 0.18 } },
  };

  const applyHtmlDirection = (lang: Locale) => {
    if (typeof document === "undefined") return;
    const normalized =
      (lang || "ar").toLowerCase().startsWith("en") ? "en" : "ar";
    const dir = normalized === "ar" ? "rtl" : "ltr";
    const root = document.documentElement;
    root.lang = normalized;
    root.dir = dir;
    root.classList.remove("dir-rtl", "dir-ltr");
    root.classList.add(dir === "rtl" ? "dir-rtl" : "dir-ltr");
  };

  const onSelectChange = (lang: Locale) => {
    if (lang === locale) return;
    // عند تغيير اللغة نحدّث الاتجاه فوراً ثم نعيد تحميل الصفحة
    applyHtmlDirection(lang);
    startTransition(() => {
      router.replace(
        // @ts-expect-error -- TypeScript سيتحقق من المطابقة بين params و pathname
        { pathname, params },
        { locale: lang },
      );
      // إجبار إعادة تحميل كاملة لضمان تطبيق كل شيء من السيرفر
      if (typeof window !== "undefined") {
        window.location.reload();
      }
    });
  };

  return (
    <DropdownMenu onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          disabled={isPending}
          className={cn(
            "group inline-flex h-11 items-center gap-2 rounded-full border border-[#442518]/15 bg-white/95 py-1 pe-3 ps-1 text-sm font-bold text-[#442518] shadow-[0_8px_28px_-18px_rgba(68,37,24,0.75)] backdrop-blur transition-all duration-300",
            "hover:-translate-y-0.5 hover:border-[#A6743C]/55 hover:shadow-[0_12px_30px_-16px_rgba(68,37,24,0.65)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A6743C]/35",
            isOpen && "border-[#A6743C]/60 bg-[#fbf6f0] shadow-md",
            isPending && "cursor-not-allowed opacity-80",
          )}
          aria-label="Change language"
        >
          <span
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f6ede5] text-xl leading-none ring-1 ring-[#442518]/10 transition-transform duration-300 group-hover:scale-105"
            aria-hidden
          >
            <span className="-translate-y-px">{active.flag}</span>
          </span>
          <span className="min-w-5 tracking-[0.08em]">{active.code}</span>
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin text-[#442518]" />
          ) : (
            <ChevronDownIcon
              className={cn(
                "h-4 w-4 text-[#A6743C] transition-transform duration-300",
                isOpen && "rotate-180",
              )}
            />
          )}
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        forceMount
        align="end"
        sideOffset={8}
        className="min-w-[220px] overflow-hidden rounded-[22px] border border-[#442518]/10 bg-[#fffdfa]/95 p-0 shadow-[0_24px_60px_-28px_rgba(68,37,24,0.75)] backdrop-blur-xl"
      >
        <motion.div
          initial={false}
          animate={isOpen ? "open" : "closed"}
          variants={dropdownVariants}
          className="space-y-1.5 p-2"
        >
          {options.map((option) => (
            <motion.div key={option.value} variants={itemVariants}>
              <DropdownMenuItem
                className={cn(
                  "flex cursor-pointer items-center justify-between rounded-2xl px-2.5 py-2.5 text-sm transition-all duration-200 focus:bg-[#f2e5d8] focus:text-[#442518]",
                  locale === option.value
                    ? "bg-[#442518] font-semibold text-white"
                    : "text-[#442518] hover:bg-[#f2e5d8]",
                )}
                onClick={() => onSelectChange(option.value)}
              >
                <span className="flex items-center gap-3">
                  <span
                    className={cn(
                      "flex h-10 w-10 items-center justify-center rounded-full text-xl leading-none ring-1",
                      locale === option.value
                        ? "bg-white/12 ring-white/20"
                        : "bg-white ring-[#442518]/10",
                    )}
                    aria-hidden
                  >
                    {option.flag}
                  </span>
                  <span className="flex flex-col">
                    <span className="font-semibold">{option.label}</span>
                    <span
                      className={cn(
                        "text-[10px] font-bold tracking-[0.16em]",
                        locale === option.value
                          ? "text-white/60"
                          : "text-[#A6743C]",
                      )}
                    >
                      {option.code}
                    </span>
                  </span>
                </span>
                {locale === option.value ? (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15">
                    <Check className="h-3.5 w-3.5 text-white" />
                  </span>
                ) : null}
              </DropdownMenuItem>
            </motion.div>
          ))}
        </motion.div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

