"use client";

import TermsHero from "@/components/terms/TermsHero";
import TOC from "@/components/faq-comp/TOC";
import SectionCard from "@/components/terms/SectionCard";
import { termsSections } from "@/components/terms/data";

export default function TermsModalContent() {
  return (
    <div className="text-slate-800 max-h-[70vh] overflow-y-auto px-2">
      <div className="grid lg:grid-cols-[250px_1fr] gap-4 mt-4">
        <TOC />
        <div className="space-y-4">
          {termsSections.map((s, i) => (
            <SectionCard key={s.id} id={s.id} title={s.title} index={i}>
              {s.body}
            </SectionCard>
          ))}
        </div>
      </div>
    </div>
  );
}
