"use client";

import { motion } from "framer-motion";

export default function TermsHero() {
  return (
    <section className="hero-bg text-white">
      <div className="container-7xl px-6 py-16">
        <motion.h1
          initial={{ opacity: 0, y: 16, filter: "blur(6px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ type: "spring", stiffness: 260, damping: 26 }}
          className="text-3xl md:text-4xl font-extrabold"
        >
          الشروط والأحكام
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            delay: 0.05,
            type: "spring",
            stiffness: 260,
            damping: 26,
          }}
          className="mt-2 text-white/90"
        >
          آخر تحديث: <span className="font-semibold">سبتمبر 2025</span>
        </motion.p>
      </div>
    </section>
  );
}
