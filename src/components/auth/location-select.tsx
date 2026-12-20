"use client";

import { useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { Input, Popover, PopoverContent, PopoverTrigger } from "@heroui/react";
import CountryFlag from "./country-flag";

export type LocationOption = { id: number; name: string; iso2?: string };
export const normalizeLocationName = (text: string) =>
  text
    .normalize("NFKD")
    .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
    .replace(/[إأآ]/g, "ا")
    .trim()
    .toLowerCase();

/** One searchable, keyboard-accessible picker for country and city references. */
export default function LocationSelect({
  items,
  value,
  onChange,
  label,
  placeholder,
  arabic,
  disabled = false,
  loading = false,
}: {
  items: LocationOption[];
  value: string;
  onChange: (id: string) => void;
  label: string;
  placeholder: string;
  arabic: boolean;
  disabled?: boolean;
  loading?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const selected = items.find((item) => String(item.id) === value);
  const filtered = items.filter((item) =>
    normalizeLocationName(item.name).includes(normalizeLocationName(search)),
  );
  return (
    <Popover
      isOpen={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setSearch("");
      }}
      placement="bottom"
      shouldBlockScroll={false}
    >
      <PopoverTrigger>
        <button
          type="button"
          disabled={disabled || loading}
          aria-label={label}
          aria-busy={loading}
          className="flex min-h-12 w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 text-start text-sm text-slate-700 outline-none focus-visible:border-slate-400 disabled:bg-slate-50 disabled:text-slate-400"
        >
          {selected?.iso2 && <CountryFlag iso2={selected.iso2} size={24} />}
          <span className="min-w-0 flex-1">
            {loading
              ? arabic
                ? "جارٍ التحميل…"
                : "Loading…"
              : selected?.name || placeholder}
          </span>
          <ChevronDown
            aria-hidden="true"
            className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`}
          />
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="w-80 max-w-[calc(100vw-3rem)] rounded-xl border border-slate-200 bg-white p-2 shadow-lg"
        dir={arabic ? "rtl" : "ltr"}
      >
        <div className="w-full space-y-2">
          <Input
            autoFocus
            aria-label={arabic ? `بحث: ${label}` : `Search ${label}`}
            placeholder={arabic ? `ابحث عن ${label}` : `Search ${label}`}
            value={search}
            onValueChange={setSearch}
            startContent={<Search className="h-4 w-4 text-slate-400" />}
            classNames={{ inputWrapper: "!bg-slate-50 !shadow-none !ring-0" }}
          />
          <div
            className="max-h-64 overflow-y-auto"
            role="listbox"
            aria-label={label}
          >
            {filtered.map((item) => (
              <button
                type="button"
                role="option"
                aria-selected={String(item.id) === value}
                key={item.id}
                onClick={() => {
                  onChange(String(item.id));
                  setOpen(false);
                  setSearch("");
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-start text-sm ${String(item.id) === value ? "bg-stone-100" : "hover:bg-slate-50"}`}
              >
                {item.iso2 && <CountryFlag iso2={item.iso2} size={24} />}
                <span className="flex-1">{item.name}</span>
                {String(item.id) === value && (
                  <Check
                    aria-hidden="true"
                    className="h-4 w-4 text-stone-500"
                  />
                )}
              </button>
            ))}
            {!filtered.length && (
              <p className="py-6 text-center text-sm text-slate-400">
                {arabic ? "لا توجد نتائج" : "No results"}
              </p>
            )}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
