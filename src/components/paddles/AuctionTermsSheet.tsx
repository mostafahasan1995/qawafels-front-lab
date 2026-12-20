"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { ModalProps } from "@heroui/react";
import { BaseModal } from "@/components/modal";
import DynamicButton from "@/components/button";

/** Pinned to the bottom edge of the screen and slides up. */
const BOTTOM_SHEET_CLASSES: ModalProps["classNames"] = {
  base: "m-0 sm:m-0 max-h-[85vh] rounded-b-none",
  wrapper: "items-end overflow-hidden",
};
const BOTTOM_SHEET_MOTION: ModalProps["motionProps"] = {
  variants: {
    enter: { y: 0, opacity: 1, transition: { duration: 0.3, ease: "easeOut" } },
    exit: { y: "100%", opacity: 0, transition: { duration: 0.2, ease: "easeIn" } },
  },
};

/**
 * The auction's own terms as a bottom sheet before a paddle purchase: the user
 * ticks the box and continues to the purchase.
 */
export default function AuctionTermsSheet({
  isOpen,
  termsHtml,
  onClose,
  onAccept,
}: {
  isOpen: boolean;
  termsHtml: string;
  onClose: () => void;
  onAccept: () => void;
}) {
  const t = useTranslations("YEARLY_PADDLE_MODAL");
  const isAr = useLocale().startsWith("ar");
  const [accepted, setAccepted] = useState(false);

  useEffect(() => {
    if (!isOpen) setAccepted(false);
  }, [isOpen]);

  return (
    <BaseModal
      isOpen={isOpen}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
      dis={t("terms_step_intro")}
      title={t("auction_terms_title")}
      placement="bottom"
      classNames={BOTTOM_SHEET_CLASSES}
      motionProps={BOTTOM_SHEET_MOTION}
      contentClassName="w-full max-w-3xl rounded-t-2xl rounded-b-none p-0 overflow-hidden"
      bodyClassName="p-0"
    >
      <div className="p-6 space-y-6 text-sm text-slate-700">
        <div
          className="space-y-2 rounded-xl border-2 border-amber-200/80 bg-amber-50/50 p-4"
          dir={isAr ? "rtl" : "ltr"}
        >
          <div
            className="max-h-[min(24rem,55vh)] overflow-y-auto rounded-lg border border-slate-200 bg-white/90 p-3 text-sm text-slate-800 [word-break:break-word] [&_a]:text-blue-600 [&_a]:underline [&_img]:max-h-96 [&_img]:max-w-full [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:ps-6 [&_ul]:my-2 [&_ul]:list-disc [&_ul]:ps-6"
            dangerouslySetInnerHTML={{ __html: termsHtml }}
          />
        </div>
        <label
          dir={isAr ? "rtl" : "ltr"}
          className="flex items-start gap-3 cursor-pointer rounded-lg border border-slate-200 bg-slate-50/80 px-4 py-3"
        >
          <input
            type="checkbox"
            checked={accepted}
            onChange={(e) => setAccepted(e.target.checked)}
            className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 text-[#442518] focus:ring-[#442518]"
          />
          <span className="text-sm font-semibold text-slate-800 leading-snug">
            {t("terms_accept_checkbox")}
          </span>
        </label>
        <DynamicButton
          onClick={onAccept}
          isDisabled={!accepted}
          className="w-full px-4 py-3 rounded-xl bg-[#442518] text-white font-bold hover:bg-[#442518]/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {t("continue_to_purchase")}
        </DynamicButton>
      </div>
    </BaseModal>
  );
}
