import HerotSectionWithBack from "@/components/hero-intro";
import { useTranslations } from "next-intl";

export default function HeroContactSection() {
  const t = useTranslations("CONTACT_PAGE");
  return (
    <HerotSectionWithBack
      title={t("hero_title")}
      description={t("hero_description")}
      gradientFrom="#442518"
      gradientTo="#A6743C"
    />
  );
}

