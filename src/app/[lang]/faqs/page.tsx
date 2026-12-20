import HerotSectionWithBack from "@/components/hero-intro";
import { Link } from "@/i18n/navigation";
import { fetchFaqCategories } from "@/lib/api";
import type { Locale } from "next-intl";
import FaqFiltersClient from "@/components/faq-comp/FaqFiltersClient";
import { metaObject } from "@/config/site.config";
import { getLocale } from "next-intl/server";

export async function generateMetadata() {
  const locale = await getLocale();
  const isArabic = locale === "ar";
  return metaObject(
    isArabic ? "الأسئلة الشائعة" : "FAQs",
    isArabic
      ? "إجابات سريعة حول المزادات والعروض وخدماتنا."
      : "Quick answers about auctions, listings and our services.",
    undefined,
    undefined,
    "/faqs",
  );
}

type Props = {
  params: Promise<{ lang: Locale }>;
};

export default async function FaqsPAge({ params }: Props) {
  const { lang } = await params;
  const isArabic = lang === "ar";

  const categories = await fetchFaqCategories(lang).catch(() => []);

  const title = isArabic ? "الأسئلة الشائعة" : "Frequently Asked Questions";
  const description = isArabic
    ? "إجابات سريعة حول المزادات والعروض وخدماتنا."
    : "Quick answers about auctions, listings and our services.";

  const homeLabel = isArabic ? "الرئيسية" : "Home";
  const breadcrumbCurrent = title;

  const quickLinksTitle = isArabic ? "روابط سريعة" : "Quick links";
  const docsTitle = isArabic ? "مستندات مهمة" : "Important documents";

  const camelAuctionsLabel = isArabic
    ? "مزادات الإبل"
    : "Camel auctions";
  const medicalServicesLabel = isArabic ? "خدمات طبية" : "Medical services";
  const transportServicesLabel = isArabic ? "خدمات نقل" : "Transport services";
  const productsLabel = isArabic
    ? "منتجات الإبل"
    : "Camel products";

  const privacyPolicyLabel = isArabic ? "سياسة الخصوصية" : "Privacy policy";
  const termsLabel = isArabic ? "الشروط والأحكام" : "Terms & conditions";

  return (
    <>
      <HerotSectionWithBack title={title} description={description} />
      <nav className=" px-6 py-4 text-sm text-(--muted-foreground)">
        <Link href="/" className="text-primary hover:underline">
          {homeLabel}
        </Link>
        <span className="mx-2">/</span>
        <span className="text-(--foreground)">{breadcrumbCurrent}</span>
      </nav>

      <div className=" px-6 pb-16 grid lg:grid-cols-[minmax(0,1fr)_340px] gap-6">
        <div className="space-y-4 min-w-0">
          <FaqFiltersClient lang={lang} categories={categories} />
        </div>
        <aside className="space-y-4">
          <div className="border-(--border) rounded-2xl shadow-sm bg-card">
            <div className="p-4">
              <h3 className="font-extrabold flex items-center flex-row justify-between gap-2 text-(--foreground)">
                {quickLinksTitle} <span>↗</span>
              </h3>
              <ul className="mt-3 text-sm space-y-2 items-start text-start text-(--card-foreground)">
                <li>
                  <Link
                    className="text-primary underline"
                    href="/annual-auctions"
                  >
                    {camelAuctionsLabel}
                  </Link>
                </li>
                <li>
                  <Link
                    className="text-primary underline"
                    href="/services/medical"
                  >
                    {medicalServicesLabel}
                  </Link>
                </li>
                <li>
                  <Link
                    className="text-primary underline"
                    href="/services/transport"
                  >
                    {transportServicesLabel}
                  </Link>
                </li>
                <li>
                  <Link
                    className="text-primary underline"
                    href="/services/products"
                  >
                    {productsLabel}
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="border-(--border) rounded-2xl shadow-sm bg-card">
            <div className="p-4">
              <h3 className="font-extrabold flex flex-row justify-between items-center gap-2 text-(--foreground)">
                {docsTitle} <span>📄</span>
              </h3>
              <ul className="mt-3 text-sm space-y-2 items-center text-start text-(--card-foreground)">
                <li>
                  <Link className=" underline" href="/privacy">
                    {privacyPolicyLabel}
                  </Link>
                </li>
                <li>
                  <Link className=" underline" href="/term-conditions">
                    {termsLabel}
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
