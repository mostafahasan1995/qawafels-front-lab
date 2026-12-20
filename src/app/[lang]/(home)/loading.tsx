import React from "react";
import "../../globals.css";

export default function Loading() {
  return (
    <>
      <section className="relative w-full sm:h-[50vh] md:h-[60vh] rounded-xl overflow-hidden bg-gradient-to-r from-gray-200 to-gray-300 shimmer"></section>
      <main className="max-w-7xl mx-auto px-4 py-8 space-y-10 animate-pulse">
        <section>
          <div className="grid sm:grid-cols-2 gap-8">
            {Array(2)
              .fill(0)
              .map((_, i) => (
                <div
                  key={i}
                  className="bg-white rounded-2xl overflow-hidden shadow-lg border border-gray-100"
                >
                  <div className="relative h-64 w-full shimmer"></div>
                  <div className="p-5 space-y-3">
                    <div className="shimmer h-6 w-1/3 rounded-md" />
                    <div className="shimmer h-4 w-2/3 rounded-md" />
                    <div className="flex gap-2 mt-4">
                      <div className="shimmer h-8 w-24 rounded-lg" />
                      <div className="shimmer h-8 w-24 rounded-lg" />
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </section>

        <section>
          <div className="flex justify-between items-center mb-6">
            <div className="shimmer h-6 w-32 rounded-md" />
            <div className="shimmer h-4 w-20 rounded-md" />
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array(4)
              .fill(0)
              .map((_, i) => (
                <div
                  key={i}
                  className="rounded-2xl bg-white p-5 border shadow-sm space-y-3"
                >
                  <div className="shimmer h-6 w-1/2 rounded-md" />
                  <div className="shimmer h-4 w-full rounded-md" />
                  <div className="shimmer h-4 w-3/4 rounded-md" />
                </div>
              ))}
          </div>
        </section>

        <section className="space-y-5">
          <div className="flex justify-between items-center">
            <div className="shimmer h-6 w-40 rounded-md" />
            <div className="shimmer h-4 w-24 rounded-md" />
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {Array(3)
              .fill(0)
              .map((_, i) => (
                <div
                  key={i}
                  className="p-6 rounded-2xl bg-white shadow border flex flex-col items-center justify-center gap-2"
                >
                  <div className="shimmer h-8 w-16 rounded-md" />
                  <div className="shimmer h-4 w-20 rounded-md" />
                </div>
              ))}
          </div>

          <div className="shimmer h-4 w-32 rounded-md" />
        </section>
      </main>
    </>
  );
}
