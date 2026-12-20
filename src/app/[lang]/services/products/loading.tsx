import React from "react";
import "../../../globals.css";

export default function Loading() {
  return (
    <div className="bg-[#FBF9F6] min-h-screen">
      {/* Header Skeleton */}
      <header className="bg-[#0F5132] text-white py-4 sm:py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="skeleton h-6 sm:h-8 w-32 sm:w-48 rounded-lg bg-white/20 mb-2" />
          <div className="skeleton h-3 sm:h-4 w-48 sm:w-72 rounded-md bg-white/10" />
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6">
        {/* Search & Filter Section */}
        <section className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm border border-gray-100">
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
            <div className="skeleton h-10 sm:h-11 flex-1 rounded-xl" />
            <div className="skeleton h-10 sm:h-11 w-full sm:w-32 rounded-xl" />
          </div>
        </section>

        {/* Category Chips */}
        <section className="flex items-center gap-2 overflow-x-auto pb-2">
          {Array(5)
            .fill(0)
            .map((_, i) => (
              <div key={i} className="skeleton h-8 sm:h-9 w-20 sm:w-24 rounded-full shrink-0" />
            ))}
        </section>

        {/* Mobile Product Cards */}
        <section className="sm:hidden space-y-3">
          {Array(4)
            .fill(0)
            .map((_, i) => (
              <div key={i} className="bg-white rounded-xl p-3 shadow-sm border border-gray-100">
                <div className="flex gap-3">
                  <div className="skeleton w-20 h-20 rounded-xl shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="skeleton h-4 w-3/4 rounded" />
                    <div className="skeleton h-3 w-full rounded" />
                    <div className="skeleton h-3 w-1/2 rounded" />
                    <div className="flex items-center justify-between mt-2">
                      <div className="skeleton h-5 w-16 rounded" />
                      <div className="skeleton h-7 w-16 rounded-lg" />
                    </div>
                  </div>
                </div>
              </div>
            ))}
        </section>

        {/* Desktop/Tablet Product Grid */}
        <section className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
          {Array(8)
            .fill(0)
            .map((_, i) => (
              <div
                key={i}
                className="bg-white rounded-xl overflow-hidden shadow-sm border border-gray-100"
              >
                <div className="skeleton h-40 sm:h-48 w-full" />
                <div className="p-3 sm:p-4 space-y-2 sm:space-y-3">
                  <div className="skeleton h-4 sm:h-5 w-3/4 rounded" />
                  <div className="space-y-1.5">
                    <div className="skeleton h-3 w-full rounded" />
                    <div className="skeleton h-3 w-2/3 rounded" />
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <div className="skeleton h-5 sm:h-6 w-20 rounded" />
                    <div className="skeleton h-8 sm:h-9 w-20 rounded-lg" />
                  </div>
                </div>
              </div>
            ))}
        </section>

        {/* Pagination Skeleton */}
        <section className="flex items-center justify-center gap-2 py-4">
          {Array(5)
            .fill(0)
            .map((_, i) => (
              <div key={i} className="skeleton h-9 w-9 rounded-lg" />
            ))}
        </section>
      </main>
    </div>
  );
}
