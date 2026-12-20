import React from "react";
import "../../globals.css";

export default function Loading() {
  return (
    <main className="max-w-7xl mx-auto px-4 py-8">
      <div className="bg-white rounded-2xl p-3 shadow mb-6 flex items-center gap-2 flex-wrap">
        <div className="shimmer h-4 w-16 rounded-md" />
        {Array(4)
          .fill(0)
          .map((_, i) => (
            <div key={i} className="shimmer h-8 w-20 rounded-lg" />
          ))}
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {Array(8)
          .fill(0)
          .map((_, i) => (
            <div
              key={i}
              className="bg-white rounded-xl overflow-hidden shadow-md relative"
            >
              <div className="relative h-56 w-full shimmer" />

              <div className="p-4 space-y-3">
                <div className="flex justify-start gap-2 items-center mb-2">
                  <div className="shimmer h-4 w-10 rounded-md" />
                  <div className="shimmer h-4 w-20 rounded-md" />
                </div>

                <div className="shimmer h-5 w-2/3 rounded-md mb-2" />

                <div className="space-y-1">
                  <div className="shimmer h-4 w-3/4 rounded-md" />
                  <div className="shimmer h-4 w-1/2 rounded-md" />
                </div>

                <div className="flex justify-between items-center mt-4">
                  <div className="shimmer h-8 w-24 rounded-xl" />
                  <div className="shimmer h-5 w-28 rounded-lg" />
                </div>
              </div>
            </div>
          ))}
      </div>
    </main>
  );
}
