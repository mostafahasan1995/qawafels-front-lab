"use client";

import React from "react";
import "../../../globals.css";

export default function Loading() {
  return (
    <main className="bg-[#FBF9F6] min-h-screen">
      <section className="max-w-7xl mx-auto px-6 py-8">
        <div className="flex flex-wrap gap-3 mb-8 animate-pulse">
          {Array(4).fill(0).map((_, i) => (
            <div key={i} className="h-10 w-28 rounded-2xl shimmer border border-gray-200" />
          ))}
          <div className="ms-auto flex items-center gap-2">
            <div className="shimmer h-10 w-40 rounded-md border border-gray-200" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
          {Array(8).fill(0).map((_, i) => (
            <div
              key={i}
              className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 flex flex-col h-[400px]" // أضفنا ارتفاع ثابت ليشبه الحقيقي
            >
              <div className="h-48 w-full shimmer" />

              <div className="p-4 flex-grow space-y-3">
                <div className="shimmer h-6 w-3/4 rounded-md" /> {/* الاسم */}
                <div className="shimmer h-4 w-1/2 rounded-md" /> {/* التخصص */}
                <div className="space-y-2 mt-4"> {/* نبذة عن الطبيب */}
                  <div className="shimmer h-3 w-full rounded-md" />
                  <div className="shimmer h-3 w-full rounded-md" />
                  <div className="shimmer h-3 w-2/3 rounded-md" />
                </div>
              </div>

              <div className="p-4 flex gap-3 border-t">
                <div className="shimmer h-10 flex-1 rounded-xl" />
                <div className="shimmer h-10 flex-1 rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}