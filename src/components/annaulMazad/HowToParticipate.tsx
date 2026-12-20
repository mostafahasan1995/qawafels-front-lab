"use client";
import { useState } from "react";
import BuyPaddleModal from "./BuyPaddleModal";
import ManagePaddlesModal from "./MangePaddlesModal";
import DynamicButton from "../button";
import { useTranslations } from "next-intl";

export default function HowToParticipate() {
  const t = useTranslations("ANNUAL_AUCTIONS_SHARING");
  const [buyOpen, setBuyOpen] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);

  return (
    <section id="how" className="py-8">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="bg-white border rounded-xl p-6">
            <div className=" w-fit mb-3 bg-green-50 border border-primary text-primary rounded-full px-3 py-1 text-sm">
              {t("how.step", { number: 1 })}
            </div>
            <h3 className="font-extrabold text-lg">{t("how.step1.title")}</h3>
            <p className="text-slate-600 mt-2">{t("how.step1.description")}</p>
            <button
              onClick={() => setBuyOpen(true)}
              className="mt-4 px-4 py-2 bg-primary text-white rounded-lg"
            >
              {t("how.step1.button")}
            </button>
          </div>

          <div className="bg-white border rounded-xl p-6">
            <div className="pill w-fit mb-3 bg-green-50 border border-primary text-primary rounded-full px-3 py-1 text-sm">
              {t("how.step", { number: 2 })}
            </div>
            <h3 className="font-extrabold text-lg">{t("how.step2.title")}</h3>
            <p className="text-slate-600 mt-2">{t("how.step2.description")} </p>
            <a
              className="mt-4 px-4 py-2 border rounded-lg inline-block"
              href="#schedule"
            >
              {t("how.step2.button")}
            </a>
          </div>

          <div className="bg-white border rounded-xl p-6">
            <div className="w-fit mb-3 bg-green-50 border border-primary text-primary rounded-full px-3 py-1 text-sm">
              {t("how.step", { number: 3 })}
            </div>
            <h3 className="font-extrabold text-lg">{t("how.step3.title")}</h3>
            <p className="text-slate-600 mt-2">{t("how.step3.description")}</p>
            <DynamicButton
              onClick={() => setManageOpen(true)}
              className="mt-4 px-4 py-2 border rounded-lg"
            >
              {t("how.step3.button")}
            </DynamicButton>
          </div>
        </div>
      </div>

      <BuyPaddleModal open={buyOpen} onClose={() => setBuyOpen(false)} />
      <ManagePaddlesModal
        open={manageOpen}
        onClose={() => setManageOpen(false)}
      />
    </section>
  );
}
