import HeroContactSection from "@/(pages)/contact/heroContact";
import Breadcrumb from "@/(pages)/contact/breadcrumb";
import ContactForm from "@/(pages)/contact/contactForm";
import InfoSection from "@/(pages)/contact/contactInfo";
import { getTranslations } from "next-intl/server";
import { metaObject } from "@/config/site.config";
// import MapSection from "@/(pages)/contact/map";

export async function generateMetadata() {
  const t = await getTranslations("");
  return metaObject(
    t("PAGES.CONTACT_US"),
    t("METADATA.DESC_CONTACT"),
    undefined,
    undefined,
    "/contact",
  );
}

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#F7FAF8] to-white text-slate-800">
      <HeroContactSection />
      <Breadcrumb />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
        <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-8 order-1">
            <ContactForm />
          </div>

          <aside className="xl:col-span-4 order-2 space-y-6 xl:sticky xl:top-24">
            <InfoSection />
            {/* <MapSection /> */}
          </aside>
        </section>
      </main>
    </div>
  );
}
