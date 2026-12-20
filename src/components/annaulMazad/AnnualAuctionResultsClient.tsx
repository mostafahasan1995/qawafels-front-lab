"use client";

type CamelSample = {
  id: string | number;
  title: string;
  type: string;
  img: string;
  price: number;
  breed?: string;
  city?: string;
  country?: string;
};

export default function AnnualAuctionResultsClient({
  title,
  camels,
}: {
  title: string;
  camels: CamelSample[];
}) {
  const sarIcon =
    "https://upload.wikimedia.org/wikipedia/commons/thumb/9/98/Saudi_Riyal_Symbol.svg/917px-Saudi_Riyal_Symbol.svg.png";

  return (
    <div dir="rtl" className="bg-[#FBF9F6] min-h-screen">
      <main className="max-w-7xl mx-auto px-4 py-8 space-y-6">
        <header className="flex flex-col gap-1">
          <h1 className="text-2xl md:text-3xl font-extrabold text-[#442518]">
            {title}
          </h1>
          <p className="text-sm text-slate-600">
            الجدول الزمني للإبل المشاركة{" "}
          </p>
        </header>

        {camels.length === 0 ? (
          <div className="rounded-2xl border bg-white p-8 text-center text-slate-600">
            لا توجد إبل لعرضها حالياً.
          </div>
        ) : (
          <section className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {camels.map((c) => (
              <div
                key={String(c.id)}
                className="bg-white rounded-2xl shadow-md border border-slate-100 overflow-hidden"
              >
                <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                  {c.img ? (
                    <img
                      src={c.img}
                      alt={c.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400 text-sm">
                      لا توجد صورة
                    </div>
                  )}
                </div>
                <div className="p-4 space-y-2">
                  <h3 className="font-bold text-slate-900 truncate">{c.title}</h3>
                  {c.type && (
                    <p className="text-xs text-slate-500">{c.type}</p>
                  )}
                  {c.breed && (
                    <p className="text-xs text-slate-500">السلالة: {c.breed}</p>
                  )}
                  <div className="flex items-center gap-1 pt-2 border-t border-slate-100">
                    <img
                      src={sarIcon}
                      alt="ر.س"
                      className="w-4 h-4"
                    />
                    <span className="font-extrabold text-[#442518]">
                      {Number(c.price).toLocaleString("ar-SA")}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </section>
        )}
      </main>
    </div>
  );
}

