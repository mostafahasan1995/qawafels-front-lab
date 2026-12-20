import HerotSectionWithBack from "@/components/hero-intro";
import Link from "next/link";
import PrivacyCard from "@/components/privacy-comp/PrivacyCard";
import { metaObject } from "@/config/site.config";
import { getLocale } from "next-intl/server";
import { fetchPrivacyPolicy } from "@/lib/api";

export async function generateMetadata() {
  const locale = await getLocale();
  const isArabic = locale === "ar";
  return metaObject(
    isArabic ? "سياسة الخصوصية" : "Privacy Policy",
    isArabic
      ? "اطّلع على سياسة الخصوصية في منصة قوافل لمعرفة كيفية جمع واستخدام وحماية بياناتك الشخصية عند استخدام خدمات المزادات والعروض والخدمات المرتبطة بالإبل. آخر تحديث: سبتمبر 2025."
      : "Read Qawafel\u2019s Privacy Policy to understand how we collect, use, and protect your personal data while using our camel auctions, listings, and related services. Last updated: September 2025.",
    undefined,
    undefined,
    "/privacy",
  );
}

export default async function PrivacyPage() {
  const locale = await getLocale();
  const isArabic = locale === "ar";

  const sections = await fetchPrivacyPolicy(locale).catch(() => []);

  return (
    <div className="min-h-screen bg-slate-50/70 text-slate-800">
      <HerotSectionWithBack
        title={isArabic ? "سياسة الخصوصية" : "Privacy Policy"}
        description={
          isArabic ? "آخر تحديث: سبتمبر 2025" : "Last updated: September 2025"
        }
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav className="py-4 text-xs sm:text-sm text-slate-500 flex flex-wrap items-center gap-1">
          <Link href="/" className="hover:text-(--g1) transition-colors">
            {isArabic ? "الرئيسية" : "Home"}
          </Link>
          <span className="mx-1 text-slate-400">/</span>
          <span className="text-slate-800 font-medium">
            {isArabic ? "سياسة الخصوصية" : "Privacy Policy"}
          </span>
        </nav>

        <main className="pb-16 ">
          <section className="space-y-6">
            {sections.length === 0 ? (
              <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
                {isArabic
                  ? "لا توجد سياسة خصوصية متاحة حالياً. يرجى المحاولة لاحقاً."
                  : "Privacy policy content is not available right now. Please try again later."}
              </div>
            ) : (
              sections.map((section, index) => (
                <PrivacyCard
                  key={section.id}
                  id={section.id}
                  title={section.title}
                  index={index}
                >
                  <p className="whitespace-pre-line leading-relaxed text-sm sm:text-base">
                    {section.body}
                  </p>
                </PrivacyCard>
              ))
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
