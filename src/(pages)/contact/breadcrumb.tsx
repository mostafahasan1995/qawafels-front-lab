import Link from "next/link";
import { useTranslations } from "next-intl";

export default function Breadcrumb() {
  const t = useTranslations("CONTACT_PAGE");
  return (
    <nav className="max-w-7xl mx-auto px-4 sm:px-6 py-4 text-sm text-slate-600">
      <Link href="/" className="hover:text-primary transition-colors">
        {t("breadcrumb_home")}
      </Link>
      <span className="mx-2">/</span>
      <span className="text-slate-900">{t("breadcrumb_current")}</span>
    </nav>
  );
}
