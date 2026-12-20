import { useTranslations } from "next-intl";

export default function MapSection() {
  const t = useTranslations("CONTACT_PAGE");

  return (
    <section className="rounded-xl border border-[#442518]/10 bg-white p-5 shadow-[0_10px_30px_rgba(15,81,50,0.08)]">
      <h3 className="text-lg font-extrabold text-[#442518]">
        {t("map_title")} {" "}
        <span className="text-sm font-normal text-slate-500">{t("map_subtitle")}</span>
      </h3>

      <div className="mt-3 overflow-hidden rounded-2xl border border-gray-200">
        <iframe
          src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3625.2792213279624!2d46.67529531500264!3d24.71355128412409!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3e2f038efc7d00af%3A0x5a43fcbf6f2f1f93!2sRiyadh%2C%20Saudi%20Arabia!5e0!3m2!1sen!2ssa!4v1676567890123!5m2!1sen!2ssa"
          width="100%"
          height="250"
          style={{ border: 0 }}
          allowFullScreen
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="rounded-2xl"
        />
      </div>
    </section>
  );
}

