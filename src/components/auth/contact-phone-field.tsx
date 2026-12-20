"use client";
import { ChevronDown, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Input, Popover, PopoverTrigger, PopoverContent } from "@heroui/react";
import { defaultCountries, parseCountry } from "react-international-phone";
import { ARAB_COUNTRY_CODES } from "@/lib/auth/login-country";
import { arabicCountryLabels } from "@/config/arabCountries";
import { normalizeContactPhone } from "@/lib/auth/contact-phone";
import CountryFlag from "./country-flag";

export default function ContactPhoneField({
  initialCountry,
  arabic,
  onChange,
}: {
  initialCountry: string;
  arabic: boolean;
  onChange: (value: string) => void;
}) {
  const [iso, setIso] = useState(initialCountry);
  const [national, setNational] = useState("");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState(false);
  useEffect(() => {
    if (!chosen) setIso(initialCountry);
  }, [initialCountry, chosen]);
  const countries = useMemo(
    () =>
      defaultCountries
        .map(parseCountry)
        .filter((c) => ARAB_COUNTRY_CODES.has(c.iso2)),
    [],
  );
  const country = countries.find((c) => c.iso2 === iso);
  const name = (c: typeof country) =>
    c ? (arabic ? arabicCountryLabels[c.iso2] || c.name : c.name) : "";
  const normalized = normalizeContactPhone(national, country?.dialCode || "");
  useEffect(() => {
    onChange(normalized);
  }, [normalized, onChange]);
  const label = arabic ? "رقم الجوال" : "Mobile number";
  return (
    <div className="space-y-1">
      <label className="text-sm">
        {label} <span className="text-red-500">*</span>
      </label>
      <div
        dir="ltr"
        className="grid grid-cols-[64px_minmax(0,1fr)] items-center rounded-xl border border-slate-200 bg-white"
      >
        <Popover isOpen={open} onOpenChange={setOpen} placement="bottom">
          <PopoverTrigger>
            <button
              type="button"
              aria-label={`${arabic ? "الدولة" : "Country"}: ${name(country)}`}
              className="flex h-14 items-center justify-center gap-2 border-r border-slate-200 bg-transparent outline-none"
            >
              {country ? <CountryFlag iso2={country.iso2} /> : <span>🌐</span>}
              <ChevronDown
                aria-hidden="true"
                className="h-4 w-4 shrink-0 text-slate-400"
              />
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-72 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
            <Input
              aria-label={arabic ? "بحث عن دولة" : "Search countries"}
              placeholder={arabic ? "ابحث عن دولة" : "Search countries"}
              startContent={
                <Search className="h-4 w-4 text-slate-400" aria-hidden="true" />
              }
              value={search}
              onValueChange={setSearch}
            />
            <div className="max-h-64 w-full overflow-y-auto">
              {countries
                .filter((c) =>
                  `${name(c)} ${c.name} ${c.dialCode}`
                    .toLowerCase()
                    .includes(search.trim().toLowerCase()),
                )
                .map((c) => (
                  <button
                    type="button"
                    key={c.iso2}
                    onClick={() => {
                      setIso(c.iso2);
                      setChosen(true);
                      setOpen(false);
                      setSearch("");
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-start hover:bg-slate-100"
                  >
                    <CountryFlag iso2={c.iso2} size={24} />
                    <span className="flex-1">{name(c)}</span>
                    <span>+{c.dialCode}</span>
                  </button>
                ))}
            </div>
          </PopoverContent>
        </Popover>
        <Input
          type="tel"
          aria-label={label}
          value={national}
          onValueChange={setNational}
          dir="ltr"
          placeholder={label}
          startContent={
            country ? (
              <span className="text-slate-500">+{country.dialCode}</span>
            ) : null
          }
          variant="flat"
          classNames={{
            inputWrapper:
              "h-14 min-h-14 !border-0 !bg-transparent !shadow-none !ring-0 after:!hidden",
            input: "outline-none",
          }}
        />
      </div>
      {national && !normalized && (
        <p className="text-xs text-red-500">
          {arabic ? "أدخل رقم جوال صحيحًا" : "Enter a valid mobile number"}
        </p>
      )}
    </div>
  );
}
