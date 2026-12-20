"use client";

import { useLocale, useTranslations } from "next-intl";

export default function TermsOfSale() {
  const locale = useLocale();
  const isRtl = (locale || "").toLowerCase().startsWith("ar");
  const t = useTranslations("INNER_AUCTIONS_TABLE.terms_of_sale");

  // Debug: Check if translations are working
  console.log("Current locale:", locale);
  console.log("Is RTL:", isRtl);
  console.log("Title translation:", t("title"));

  return (
    <div
      className="bg-white border-2 border-gray-100 rounded-2xl p-6 soft shadow-lg"
      dir={isRtl ? "rtl" : "ltr"}
    >
      <div className="flex items-center gap-3 mb-6 pb-3 border-b border-gray-100">
        <div className="w-2 h-8 bg-linear-to-b from-green-600 to-green-700 rounded-full"></div>
        <h3 className="font-bold text-xl text-gray-800">
          {t("title") || (isRtl ? "شروط البيع" : "Terms of Sale")}
        </h3>
      </div>

      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-6 h-6 rounded-full bg-green-100 flex items-center justify-center shrink-0 mt-0.5">
            <div className="w-2 h-2 rounded-full bg-green-600"></div>
          </div>
          <p className="text-sm text-gray-700 leading-relaxed">
            {t("payment_method") ||
              (isRtl
                ? "الدفع يتم عبر المحفظة أو طرق الدفع المتاحة حسب النظام."
                : "Payment is made via the wallet or available payment methods according to the system.")}
          </p>
        </div>

        <div className="flex items-start gap-3">
          <div className="w-6 h-6 rounded-full bg-green-100 flex items-center justify-center shrink-0 mt-0.5">
            <div className="w-2 h-2 rounded-full bg-green-600"></div>
          </div>
          <p className="text-sm text-gray-700 leading-relaxed">
            {t("completion_deadline") ||
              (isRtl
                ? "بعد دفع العربون، يجب استكمال الإجراءات خلال 3 أيام."
                : "After paying the down payment, procedures must be completed within 3 days.")}
          </p>
        </div>

        <div className="flex items-start gap-3">
          <div className="w-6 h-6 rounded-full bg-green-100 flex items-center justify-center shrink-0 mt-0.5">
            <div className="w-2 h-2 rounded-full bg-green-600"></div>
          </div>
          <p className="text-sm text-gray-700 leading-relaxed">
            {t("buyer_costs") ||
              (isRtl
                ? "المشتري يتحمل تكاليف النقل والفحص البيطري إن وجد."
                : "The buyer bears the costs of transportation and veterinary examination, if any.")}
          </p>
        </div>

        <div className="flex items-start gap-3">
          <div className="w-6 h-6 rounded-full bg-green-100 flex items-center justify-center shrink-0 mt-0.5">
            <div className="w-2 h-2 rounded-full bg-green-600"></div>
          </div>
          <p className="text-sm text-gray-700 leading-relaxed">
            {t("no_refund") ||
              (isRtl
                ? "لايمكن استرداد قيمة المضرب بعد ارساء المزاد عليك."
                : "The down payment cannot be refunded after confirming the purchase.")}
          </p>
        </div>
      </div>
    </div>
  );
}
