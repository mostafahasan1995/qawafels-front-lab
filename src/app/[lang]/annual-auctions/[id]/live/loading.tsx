import React from "react";
import "../../../../globals.css";

export default function Loading() {
  return (
    <div className="bg-[#FBF9F6] text-slate-800 min-h-screen">
      {/* Header Skeleton */}
      <header className="bg-[#0F5132] text-white py-3 sm:py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="space-y-2">
            <div className="skeleton h-6 sm:h-8 w-48 sm:w-64 rounded-lg bg-white/20" />
            <div className="skeleton h-3 sm:h-4 w-36 sm:w-48 rounded-md bg-white/10" />
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="skeleton h-8 w-8 rounded-full bg-red-500/50 animate-pulse" />
            <div className="skeleton h-8 w-20 sm:w-24 rounded-full bg-white/20" />
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6">
        {/* Live Video Section */}
        <section className="grid lg:grid-cols-[2fr,1fr] gap-4 sm:gap-6 items-start">
          <div className="relative">
            <div className="skeleton aspect-video rounded-xl bg-slate-300" />
            {/* Live badge overlay */}
            <div className="absolute top-3 left-3 flex items-center gap-2">
              <div className="skeleton h-6 w-16 rounded-full bg-red-500/60" />
            </div>
          </div>
          {/* Current Item Sidebar - Desktop only */}
          <div className="hidden lg:block bg-white rounded-2xl p-4 shadow-lg space-y-4">
            <div className="skeleton h-6 w-32 rounded-md" />
            <div className="skeleton h-40 w-full rounded-xl" />
            <div className="space-y-2">
              <div className="skeleton h-4 w-3/4 rounded" />
              <div className="skeleton h-4 w-1/2 rounded" />
            </div>
            <div className="skeleton h-10 w-full rounded-xl" />
          </div>
        </section>

        {/* Current Bidding Section */}
        <section className="bg-white rounded-2xl p-4 sm:p-5 shadow-lg space-y-3 sm:space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="skeleton h-5 sm:h-6 w-32 sm:w-40 rounded-md" />
            <div className="skeleton h-9 sm:h-10 w-full sm:w-32 rounded-full" />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-4">
            {Array(4)
              .fill(0)
              .map((_, i) => (
                <div key={i} className="skeleton h-14 sm:h-16 rounded-xl" />
              ))}
          </div>
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
            <div className="skeleton h-11 sm:h-12 flex-1 rounded-xl" />
            <div className="skeleton h-11 sm:h-12 w-full sm:w-32 rounded-xl" />
          </div>
        </section>

        {/* Table Section */}
        <section className="space-y-3 sm:space-y-4">
          {/* Day Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2">
            {Array(4)
              .fill(0)
              .map((_, i) => (
                <div
                  key={i}
                  className="skeleton h-8 sm:h-9 w-16 sm:w-20 rounded-full shrink-0"
                />
              ))}
          </div>

          {/* Mobile Cards View */}
          <div className="sm:hidden space-y-3">
            {Array(5)
              .fill(0)
              .map((_, i) => (
                <div
                  key={i}
                  className="bg-white rounded-xl p-3 shadow-sm border border-slate-100"
                >
                  <div className="flex items-center gap-3">
                    <div className="skeleton w-14 h-12 rounded-lg shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="skeleton h-4 w-3/4 rounded" />
                      <div className="skeleton h-3 w-1/2 rounded" />
                    </div>
                    <div className="skeleton h-6 w-14 rounded-full" />
                  </div>
                  <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <div className="skeleton h-4 w-20 rounded" />
                    <div className="skeleton h-8 w-20 rounded-lg" />
                  </div>
                </div>
              ))}
          </div>

          {/* Desktop Table View */}
          <div className="hidden sm:block bg-white rounded-2xl shadow-md border border-slate-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50">
                    {Array(6)
                      .fill(0)
                      .map((_, i) => (
                        <th key={i} className="p-3 border-b border-slate-100">
                          <div className="skeleton h-4 w-16 mx-auto rounded" />
                        </th>
                      ))}
                  </tr>
                </thead>
                <tbody>
                  {Array(5)
                    .fill(0)
                    .map((_, i) => (
                      <tr key={i} className="border-b border-slate-100">
                        <td className="p-3">
                          <div className="skeleton h-5 w-8 mx-auto rounded" />
                        </td>
                        <td className="p-3">
                          <div className="flex items-center gap-3">
                            <div className="skeleton w-12 h-10 rounded-lg shrink-0" />
                            <div className="space-y-1.5">
                              <div className="skeleton h-4 w-24 rounded" />
                              <div className="skeleton h-3 w-16 rounded" />
                            </div>
                          </div>
                        </td>
                        <td className="p-3">
                          <div className="skeleton h-4 w-20 mx-auto rounded" />
                        </td>
                        <td className="p-3">
                          <div className="skeleton h-4 w-16 mx-auto rounded" />
                        </td>
                        <td className="p-3">
                          <div className="skeleton h-6 w-16 mx-auto rounded-full" />
                        </td>
                        <td className="p-3">
                          <div className="skeleton h-8 w-16 mx-auto rounded-lg" />
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
