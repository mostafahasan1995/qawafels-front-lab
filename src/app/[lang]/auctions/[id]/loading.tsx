import React from "react";
import "../../../globals.css";

export default function Loading() {
  return (
    <div className="bg-[#FBF9F6] text-slate-800 min-h-screen" dir="rtl">
      <main className="max-w-7xl mx-auto px-4 py-8 pb-28 sm:pb-8 space-y-10">
        <div className="grid lg:grid-cols-3 gap-6">
          {/* ── Main Content Area ── */}
          <div className="lg:col-span-2 space-y-6">
            {/* Hero Image + Thumbnails (MediaSection) */}
            <div className="bg-white rounded-2xl overflow-hidden shadow">
              <div className="shimmer w-full h-80 rounded-none" />
              <div className="p-4 grid grid-cols-4 gap-3">
                {Array(4)
                  .fill(0)
                  .map((_, i) => (
                    <div
                      key={i}
                      className="shimmer h-20 w-full rounded-lg"
                    />
                  ))}
              </div>
            </div>

            {/* Info Section */}
            <div className="bg-white rounded-2xl p-5 shadow space-y-3">
              <div className="shimmer h-5 w-1/3 rounded-md" />
              <div className="shimmer h-4 w-full rounded-md" />
              <div className="shimmer h-4 w-4/5 rounded-md" />
              <div className="shimmer h-4 w-2/3 rounded-md" />
            </div>

            {/* Camel Details Table */}
            <div className="bg-white rounded-2xl p-5 shadow">
              <div className="shimmer h-6 w-1/4 mb-4 rounded-md" />
              <div className="grid md:grid-cols-2 gap-4">
                {Array(2)
                  .fill(0)
                  .map((_, t) => (
                    <div
                      key={t}
                      className="border rounded-xl overflow-hidden"
                    >
                      {Array(5)
                        .fill(0)
                        .map((_, r) => (
                          <div
                            key={r}
                            className="flex items-center border-b last:border-b-0 p-3 gap-4"
                          >
                            <div className="shimmer h-4 w-24 rounded-md" />
                            <div className="shimmer h-4 flex-1 rounded-md" />
                          </div>
                        ))}
                    </div>
                  ))}
              </div>
            </div>

            {/* Documents Section */}
            <div className="bg-white rounded-2xl p-5 shadow">
              <div className="shimmer h-6 w-1/4 mb-4 rounded-md" />
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array(3)
                  .fill(0)
                  .map((_, i) => (
                    <div
                      key={i}
                      className="shimmer h-44 w-full rounded-xl"
                    />
                  ))}
              </div>
            </div>

            {/* Videos Section */}
            <div className="bg-white rounded-2xl p-5 shadow">
              <div className="shimmer h-6 w-1/4 mb-4 rounded-md" />
              <div className="shimmer h-56 w-full rounded-xl" />
            </div>
          </div>

          {/* ── Sidebar ── */}
          <aside className="space-y-6">
            {/* Main Sidebar Card (Title + Price + Timer + Actions) */}
            <div className="bg-white rounded-2xl p-5 shadow space-y-4">
              {/* Title + Badges */}
              <div className="flex items-center justify-between">
                <div className="shimmer h-6 w-2/5 rounded-md" />
                <div className="flex items-center gap-2">
                  <div className="shimmer h-6 w-14 rounded" />
                  <div className="shimmer h-6 w-14 rounded" />
                </div>
              </div>

              {/* Breed & Gender */}
              <div className="flex items-center gap-2">
                <div className="shimmer h-4 w-32 rounded-md" />
                <div className="shimmer h-4 w-24 rounded-md" />
              </div>

              {/* Current Price Box */}
              <div className="p-3 rounded-xl bg-gradient-to-br from-slate-50 to-slate-100/50 border border-slate-100">
                <div className="shimmer h-3 w-20 rounded-md mb-2" />
                <div className="shimmer h-8 w-36 rounded-md" />
              </div>

              {/* Dates Row */}
              <div className="grid grid-cols-2 gap-3">
                {Array(2)
                  .fill(0)
                  .map((_, i) => (
                    <div
                      key={i}
                      className="p-2.5 rounded-xl bg-slate-50 border border-slate-100"
                    >
                      <div className="shimmer h-3 w-16 rounded-md mb-1.5" />
                      <div className="shimmer h-4 w-28 rounded-md" />
                    </div>
                  ))}
              </div>

              {/* Countdown Timer */}
              <div className="p-3 sm:p-4">
                <div className="shimmer h-3 w-20 rounded-md mb-3 mx-auto" />
                <div className="grid grid-cols-3 gap-2 max-w-xs mx-auto">
                  {Array(3)
                    .fill(0)
                    .map((_, i) => (
                      <div
                        key={i}
                        className="rounded-xl border border-gray-200 px-2 py-3 sm:px-4 sm:py-1 text-center"
                      >
                        <div className="shimmer h-3 w-10 rounded-md mb-1 mx-auto" />
                        <div className="shimmer h-6 w-8 rounded-md mx-auto" />
                      </div>
                    ))}
                </div>
              </div>

              {/* Bid Button */}
              <div className="shimmer h-14 w-full rounded-xl" />

              {/* Share/Favorite Row */}
              <div className="flex items-center gap-3">
                <div className="shimmer h-10 w-20 rounded-lg" />
                <div className="shimmer h-10 w-28 rounded-xl" />
              </div>
            </div>

            {/* Live Bidders Card */}
            <div className="bg-white rounded-2xl p-5 shadow space-y-3">
              <div className="shimmer h-5 w-1/3 rounded-md" />
              {Array(4)
                .fill(0)
                .map((_, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50"
                  >
                    <div className="shimmer h-4 w-28 rounded-md" />
                    <div className="shimmer h-4 w-16 rounded-md" />
                  </div>
                ))}
            </div>

            {/* Conditions Card */}
            <div className="bg-white rounded-2xl p-5 shadow space-y-3">
              <div className="shimmer h-5 w-1/3 rounded-md" />
              {Array(4)
                .fill(0)
                .map((_, i) => (
                  <div
                    key={i}
                    className="p-3 rounded-xl border"
                  >
                    <div className="shimmer h-4 w-4/5 rounded-md" />
                  </div>
                ))}
            </div>

            {/* Owner Info Card */}
            <div className="bg-white rounded-2xl p-5 shadow space-y-2">
              <div className="shimmer h-5 w-1/3 rounded-md" />
              <div className="shimmer h-4 w-1/2 rounded-md" />
              <div className="shimmer h-3 w-1/3 rounded-md" />
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
