import React from "react";
import "../../../globals.css";

export default function Loading() {
  return (
    <div className="bg-[#FBF9F6] min-h-screen">
      {/* Hero Header Skeleton */}
      <header className="relative h-[280px] sm:h-[340px] md:h-[400px] skeleton bg-slate-200">
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
        <div className="absolute bottom-0 w-full p-4 sm:p-6 space-y-2 sm:space-y-3">
          <div className="skeleton h-6 sm:h-8 w-48 sm:w-64 rounded-lg bg-white/30" />
          <div className="skeleton h-3 sm:h-4 w-64 sm:w-96 rounded-md bg-white/20" />
          <div className="flex flex-wrap gap-2 sm:gap-3 mt-3 sm:mt-4">
            <div className="skeleton h-9 sm:h-10 w-24 sm:w-28 rounded-full bg-white/20" />
            <div className="skeleton h-9 sm:h-10 w-24 sm:w-28 rounded-full bg-white/20" />
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 sm:space-y-8">
        {/* Info Section Skeleton */}
        <section className="bg-white rounded-2xl p-4 sm:p-6 shadow-lg space-y-4">
          <div className="skeleton h-5 sm:h-6 w-32 sm:w-40 rounded-md" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            {Array(4)
              .fill(0)
              .map((_, i) => (
                <div key={i} className="space-y-2">
                  <div className="skeleton h-3 sm:h-4 w-16 sm:w-20 rounded" />
                  <div className="skeleton h-5 sm:h-6 w-20 sm:w-28 rounded" />
                </div>
              ))}
          </div>
        </section>

        {/* Countdown Section */}
        <section className="bg-white rounded-2xl p-4 sm:p-6 shadow-lg">
          <div className="skeleton h-5 sm:h-6 w-40 sm:w-48 rounded-md mb-4" />
          <div className="grid grid-cols-4 gap-2 sm:gap-4">
            {Array(4)
              .fill(0)
              .map((_, i) => (
                <div key={i} className="skeleton h-16 sm:h-20 rounded-xl" />
              ))}
          </div>
        </section>

        {/* Items Section Title */}
        <div className="skeleton h-6 sm:h-7 w-36 sm:w-48 rounded-md" />

        {/* Mobile Cards View */}
        <section className="sm:hidden space-y-3">
          {Array(4)
            .fill(0)
            .map((_, i) => (
              <div
                key={i}
                className="bg-white rounded-xl overflow-hidden shadow-sm border border-gray-100"
              >
                <div className="flex gap-3 p-3">
                  <div className="skeleton w-20 h-16 rounded-lg shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="skeleton h-4 w-3/4 rounded" />
                    <div className="skeleton h-3 w-1/2 rounded" />
                    <div className="skeleton h-3 w-2/3 rounded" />
                  </div>
                </div>
                <div className="px-3 pb-3">
                  <div className="skeleton h-9 w-full rounded-lg" />
                </div>
              </div>
            ))}
        </section>

        {/* Desktop/Tablet Grid View */}
        <section className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {Array(6)
            .fill(0)
            .map((_, i) => (
              <div
                key={i}
                className="bg-white rounded-xl overflow-hidden shadow-sm border border-gray-100"
              >
                <div className="skeleton h-40 sm:h-48 w-full" />
                <div className="p-3 sm:p-4 space-y-2 sm:space-y-3">
                  <div className="skeleton h-4 sm:h-5 w-2/3 rounded-md" />
                  <div className="space-y-1.5 sm:space-y-2">
                    <div className="skeleton h-3 w-3/4 rounded-md" />
                    <div className="skeleton h-3 w-1/2 rounded-md" />
                  </div>
                  <div className="skeleton h-8 sm:h-9 w-full rounded-lg mt-2 sm:mt-3" />
                </div>
              </div>
            ))}
        </section>
      </main>
    </div>
  );
}
