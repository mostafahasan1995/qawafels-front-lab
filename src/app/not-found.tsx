"use client";

import Link from "next/link";
import "./globals.css";

export default function NotFound() {
  return (
    <>
      <main className="relative min-h-screen flex items-center justify-center bg-gradient-to-br from-[#faf7f0] via-[#f7faf9] to-[#f3efe6] overflow-hidden">
        <div className="absolute rounded-full bg-[#c6d9c4] w-[360px] h-[360px] top-[-60px] right-[-60px] opacity-30 blur-2xl animate-[float_16s_ease-in-out_infinite]"></div>
        <div className="absolute rounded-full bg-[#e6d9b6] w-[280px] h-[280px] bottom-[12%] left-[-80px] opacity-30 blur-2xl animate-[float_16s_ease-in-out_infinite]"></div>
        <div className="absolute rounded-full bg-[#b8ead3] w-[220px] h-[220px] top-[35%] left-[32%] opacity-30 blur-2xl animate-[float_16s_ease-in-out_infinite]"></div>

        <section className="relative z-10 w-full max-w-3xl px-6 flex items-center justify-center">
          <div className="bg-white/75 backdrop-blur-xl border border-emerald-100 rounded-2xl shadow-lg px-8 py-10 text-center animate-fade-in">
            <h1 className="text-7xl md:text-8xl font-extrabold tracking-wider bg-clip-text text-transparent bg-gradient-to-r from-[#442518] via-[#A6743C] to-[#442518] animate-shine">
              404
            </h1>

            <h2 className="text-2xl md:text-3xl font-bold mt-3">
              عذراً، الصفحة غير موجودة في قوافل
            </h2>
            <p className="text-slate-600 mt-3">
              يبدو أنّ الرابط غير صحيح أو أنّالمحتوى قد تمت إزالته.
            </p>

            <div className="mt-7 flex flex-col md:flex-row items-center justify-center gap-3">
              <Link
                href={`/`}
                className="relative overflow-hidden btn-main inline-flex items-center gap-2 rounded-xl bg-[#442518] hover:bg-[#A6743C] text-white px-6 py-3 font-semibold shadow-md transition"
              >
                العودة إلى الرئيسية
              </Link>

              <Link
                href="/auctions"
                className="inline-flex items-center gap-2 rounded-xl bg-[#B89A5A] hover:brightness-95 text-white px-5 py-3 font-semibold transition"
              >
                استكشاف المزادات
              </Link>

              <button
                onClick={() => history.back()}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 hover:border-emerald-300 text-emerald-800 hover:text-emerald-900 bg-white/70 px-5 py-3 font-semibold shadow-sm transition"
              >
                رجوع
              </button>
            </div>

            <div className="mt-6 text-sm text-slate-500">
              أو جرّب{" "}
              <Link
                href="/search"
                className="text-[#A6743C] hover:text-[#442518] underline decoration-emerald-300"
              >
                البحث
              </Link>{" "}
              عن إبلك المفضل.
            </div>
          </div>
        </section>

        <div className="absolute bottom-0 left-0 right-0 pointer-events-none">
          <svg
            preserveAspectRatio="none"
            viewBox="0 0 1440 90"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              fill="#f3efe6"
              d="M0,30 C180,90 360,0 540,30 C720,60 900,120 1080,45 C1260,-30 1440,60 1440,60 L1440,90 L0,90 Z"
            ></path>
          </svg>
        </div>
      </main>
    </>
  );
}

