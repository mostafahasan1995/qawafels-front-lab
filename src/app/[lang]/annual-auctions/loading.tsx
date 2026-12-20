import React from "react";
import "../../globals.css";

export default function Loading() {
  return (
    <main className="min-h-screen bg-[#f4f6f8]">
      <section className="max-w-6xl mx-auto px-6 py-10 animate-pulse">
        <div className="flex flex-wrap justify-center gap-3 mb-10">
          {Array(6)
            .fill(0)
            .map((_, i) => (
              <div
                key={i}
                className="h-10 w-28 rounded-full shimmer border border-gray-200"
              />
            ))}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array(6)
            .fill(0)
            .map((_, i) => (
              <div
                key={i}
                className="bg-white rounded-xl overflow-hidden shadow-sm border border-gray-100"
              >
                <div className="relative h-48 w-full shimmer" />

                <div className="p-4 space-y-3">
                  <div className="shimmer h-5 w-2/3 rounded-md" />

                  <div className="space-y-2 mt-3">
                    <div className="shimmer h-3 w-3/4 rounded-md" />
                    <div className="shimmer h-3 w-2/3 rounded-md" />
                    <div className="shimmer h-3 w-1/2 rounded-md" />
                    <div className="shimmer h-3 w-1/3 rounded-md" />
                  </div>

                  <div className="grid grid-cols-4 gap-2 mt-4">
                    {Array(4)
                      .fill(0)
                      .map((_, j) => (
                        <div
                          key={j}
                          className="shimmer h-10 w-full rounded-md"
                        />
                      ))}
                  </div>

                  <div className="shimmer h-9 w-full rounded-lg mt-4" />
                </div>
              </div>
            ))}
        </div>
      </section>
    </main>
  );
}
