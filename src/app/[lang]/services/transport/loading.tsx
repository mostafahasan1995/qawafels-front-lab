import React from "react";
import "../../../globals.css";

export default function Loading() {
  return (
    <main className="bg-[#FBF9F6] min-h-screen">
      {/* <section className="bg-gradient-to-tr from-[#0F5132] to-[#1B7A50] text-white py-14 px-6">
        <div className="max-w-7xl mx-auto text-start space-y-3 animate-pulse">
          <div className="shimmer h-8 w-48 rounded-md" />
          <div className="shimmer h-4 w-72 rounded-md" />
        </div>
      </section>
 */}
      <section className="max-w-7xl mx-auto px-6 py-10">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 animate-pulse">
          {Array(12)
            .fill(0)
            .map((_, i) => (
              <div
                key={i}
                className="bg-white rounded-2xl overflow-hidden shadow-md border border-gray-100"
              >
                <div className="relative h-44 w-full shimmer" />
                <div className="p-4 space-y-3">
                  <div className="shimmer h-5 w-1/2 rounded-md" />
                  <div className="shimmer h-4 w-3/4 rounded-md" />
                  <div className="flex gap-2 mt-3">
                    <div className="shimmer h-8 w-20 rounded-xl" />
                    <div className="shimmer h-8 w-20 rounded-xl" />
                  </div>
                </div>
              </div>
            ))}
        </div>

        <div className="mt-8 text-center">
          <div className="shimmer h-10 w-32 mx-auto rounded-xl" />
        </div>
      </section>
    </main>
  );
}
