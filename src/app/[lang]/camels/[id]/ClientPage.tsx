"use client";

import { useState, useMemo, useEffect } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useSetAtom } from "jotai";
import Image from "next/image";
import { useSession } from "@/auth/session-provider";
import { useResumeAfterLogin } from "@/auth/use-resume-after-login";
import {
  loginModalAtom,
  pendingLoginIntentAtom,
} from "@/components/state/loginAtom";
import {
  MapPin,
  UserRound,
  Volume2,
  Maximize2,
  Eye,
  ExternalLink,
  Download,
  Award,
  FileText,
  Info,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import PdfViewer from "@/components/viewers/PdfViewer";
import { BaseModal } from "@/components/modal";
import PaymentMethodSelector from "@/components/payment/PaymentMethodSelector";
import { parseMoneyValue } from "@/lib/moneyParse";
import { camelTypeLabel } from "@/lib/camelTypeOptions";
import { cn } from "@/utlis";

interface Props {
  item: any;
}

const fmtMoney = (n: number) =>
  n.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const pad2 = (n: number) => String(n).padStart(2, "0");

function formatCreatedAt(dateStr: string, isRTL: boolean): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  if (!isRTL) {
    return d.toLocaleString("en-US", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  }
  const day = pad2(d.getDate());
  const month = pad2(d.getMonth() + 1);
  const year = d.getFullYear();
  let h = d.getHours();
  const min = pad2(d.getMinutes());
  const ap = h >= 12 ? "م" : "ص";
  h = h % 12 || 12;
  return `${day}/${month}/${year}، ${h}:${min} ${ap}`;
}

function formatBirthDate(dateStr: string): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return `${pad2(d.getDate())}-${pad2(d.getMonth() + 1)}-${d.getFullYear()}`;
}

export default function CamelDetailsClientPage({ item }: Props) {
  const lang = useLocale();
  const tFilters = useTranslations("AUCTIONS_FILTERS");
  const isRTL = lang === "ar";

  const [selectedPdf, setSelectedPdf] = useState<{
    url: string;
    title: string;
  } | null>(null);
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [purchaseOpen, setPurchaseOpen] = useState(false);
  const session = useSession();
  const setLoginModal = useSetAtom(loginModalAtom);
  const setPendingIntent = useSetAtom(pendingLoginIntentAtom);

  // Buying needs an account: send anonymous visitors to the login modal instead
  // of opening a purchase flow that would fail at submit time.
  const handleBuyNow = () => {
    if (!session) {
      setPendingIntent("camel-purchase");
      setLoginModal(true);
      return;
    }
    setPurchaseOpen(true);
  };
  // Once login finishes, reopen the purchase the visitor was interrupted on.
  useResumeAfterLogin("camel-purchase", handleBuyNow);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [videoFullscreen, setVideoFullscreen] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!item) return null;

  const status = item?.status?.toLowerCase() || "";
  const isActive = status === "active" || status === "sold";
  const animalType = String(item?.animal_type || "").toLowerCase();

  const mainImage = (() => {
    const files = item?.files;
    if (Array.isArray(files)) {
      const f = files.find(
        (f: any) => f.collection_name === "main_image",
      );
      if (f?.url) return f.url;
    }
    return (
      item?.main_image?.url || item?.media_files?.main_image?.url || ""
    );
  })();

  const additionalImages: string[] = (() => {
    const files = item?.files;
    if (Array.isArray(files)) {
      return files
        .filter(
          (f: any) =>
            f.collection_name === "additional_images" && f.url,
        )
        .map((f: any) => f.url);
    }
    const imgs: string[] = [];
    if (item?.additional_images?.length) {
      item.additional_images.forEach((img: any) => {
        if (img?.url) imgs.push(img.url);
      });
    }
    if (item?.media_files?.additional_images?.length) {
      item.media_files.additional_images.forEach((img: any) => {
        if (img?.url) imgs.push(img.url);
      });
    }
    return imgs;
  })();

  const allImages = useMemo(() => {
    const arr: string[] = [];
    if (mainImage) arr.push(mainImage);
    additionalImages.forEach((u) => u && arr.push(u));
    return arr;
  }, [mainImage, additionalImages]);

  const activeImage = allImages[Math.min(activeImageIdx, Math.max(allImages.length - 1, 0))] || "";

  const openImageAt = (index: number) => {
    setActiveImageIdx(Math.max(0, Math.min(index, allImages.length - 1)));
    setLightboxOpen(true);
  };
  const goPrevImage = () =>
    setActiveImageIdx((i) => (i - 1 + allImages.length) % allImages.length);
  const goNextImage = () =>
    setActiveImageIdx((i) => (i + 1) % allImages.length);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxOpen(false);
        return;
      }
      if (e.key === "ArrowLeft") goPrevImage();
      if (e.key === "ArrowRight") goNextImage();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxOpen, allImages.length]);

  const getFileUrl = (name: string): string | null => {
    const files = item?.files;
    if (Array.isArray(files)) {
      const f = files.find((f: any) => f.collection_name === name);
      if (f?.url) return f.url;
    }
    const media = item?.media_files;
    if (!media) return null;
    const val = media[name];
    if (!val) return null;
    if (typeof val === "string") return val;
    return val?.url || null;
  };

  const videos: { url: string; title: string }[] = (() => {
    const arr: { url: string; title: string }[] = [];
    if (Array.isArray(item?.videos)) {
      item.videos.forEach((v: any) => {
        const url = typeof v === "string" ? v : v?.url;
        if (url) arr.push({ url, title: v?.title || "video" });
      });
    }
    const files = item?.files;
    if (Array.isArray(files)) {
      files
        .filter((f: any) => f.collection_name === "video")
        .forEach((f: any, i: number) => {
          if (f?.url) {
            arr.push({ url: f.url, title: `video-${i + 1}` });
          }
        });
    }
    const mv = item?.media_files?.video;
    if (mv && !arr.length) {
      const url = typeof mv === "string" ? mv : mv?.url;
      if (url) arr.push({ url, title: "video" });
    }
    return arr;
  })();

  const price =
    parseMoneyValue(item?.total_price) ?? parseMoneyValue(item?.price);
  const deposit =
    parseMoneyValue(item?.deposit) ?? (price ? Math.round(price * 0.2) : null);
  const camel = item?.camel || null;
  const hasLocation = Boolean(item?.lat && item?.lng);

  const state = item?.state || item?.city || item?.location || null;
  const country = item?.country || (isRTL ? "المملكة العربية السعودية" : "Saudi Arabia");
  const locationText = [state, country].filter(Boolean).join(", ");

  const sellerName =
    item?.seller?.name ||
    item?.seller_name ||
    item?.created_by?.name ||
    null;

  const medicalCertUrl = getFileUrl("medical_exam_certificate");
  const infoCertUrl = getFileUrl("info_certificate");
  const ownerDocUrl = getFileUrl("owner_document");

  const docs: {
    url: string;
    title: string;
    icon: "award" | "file";
  }[] = [];
  if (infoCertUrl)
    docs.push({
      url: infoCertUrl,
      title: isRTL ? "شهادة المعلومات" : "Information Certificate",
      icon: "award",
    });
  if (medicalCertUrl)
    docs.push({
      url: medicalCertUrl,
      title: isRTL ? "شهادة الفحص الطبي" : "Medical Certificate",
      icon: "award",
    });
  if (ownerDocUrl)
    docs.push({
      url: ownerDocUrl,
      title: isRTL ? "وثيقة المالك" : "Owner Document",
      icon: "file",
    });

  const openPdf = (url: string, title: string) => {
    setSelectedPdf({ url, title });
    setPdfModalOpen(true);
  };

  const animalInfoFieldsRaw: { label: string; value: string }[] = [];
  const pushIf = (label: string, value: any) => {
    if (value != null && String(value).trim() !== "") {
      animalInfoFieldsRaw.push({ label, value: String(value) });
    }
  };

  const nameLabel = isRTL
    ? animalType === "horse"
      ? "اسم الحصان"
      : "اسم الإبل"
    : "Name";
  let ageValue = camel?.animal_age || camel?.age || item?.age_category || null;
  if (ageValue != null && /^\d+(\.\d+)?$/.test(String(ageValue))) {
    ageValue = `${ageValue} ${isRTL ? "سنة" : "years"}`;
  }
  const birthValue = camel?.birth_date || camel?.dob || null;
  const camelTypeText = camelTypeLabel(camel?.type, tFilters, "type.");
  const animalTypeLabel =
    item?.animal_type === "camel"
      ? tFilters("animal_type.camel")
      : item?.animal_type;

  if (camel) {
    pushIf(nameLabel, camel.name || camel.animal_name);
    pushIf(isRTL ? "النوع" : "Type", camelTypeText);
    pushIf(isRTL ? "السلالة" : "Breed", item?.breed || camel.breed);
    pushIf(isRTL ? "تاريخ الميلاد" : "Birth Date", birthValue);
    pushIf(isRTL ? "العمر" : "Age", ageValue);
    pushIf(
      isRTL ? "الجنس" : "Gender",
      camel.gender === "male"
        ? (isRTL ? "ذكر" : "Male")
        : camel.gender === "female"
          ? (isRTL ? "أنثى" : "Female")
          : camel.gender,
    );
    pushIf(isRTL ? "اسم الأب" : "Sire Name", camel.sire_name || camel.father_name);
    pushIf(
      isRTL ? "الارتفاع" : "Height",
      camel.height ? `${camel.height} ${isRTL ? "سم" : "cm"}` : undefined,
    );
    pushIf(isRTL ? "اللون" : "Color", camel.animal_color || camel.color);
    pushIf(isRTL ? "اسم الأم" : "Dam Name", camel.dam_name || camel.mother_name);
    pushIf(
      isRTL ? "اسم أبو الأم" : "Damsire Name",
      camel.damsire_name || camel.grandfather_name,
    );
    pushIf(
      isRTL ? "الوزن" : "Weight",
      camel.weight ? `${camel.weight} ${isRTL ? "كجم" : "kg"}` : undefined,
    );
    pushIf(isRTL ? "عدد الرؤوس" : "Group Count", camel.group_count);
    pushIf(isRTL ? "نوع الحيوان" : "Animal Type", animalTypeLabel);
  } else {
    pushIf(isRTL ? "نوع الحيوان" : "Animal Type", animalTypeLabel);
    pushIf(isRTL ? "السلالة" : "Breed", item?.breed);
    pushIf(isRTL ? "فئة العمر" : "Age Category", item?.age_category);
  }

  const half = Math.ceil(animalInfoFieldsRaw.length / 2);
  const infoCol1 = animalInfoFieldsRaw.slice(0, half);
  const infoCol2 = animalInfoFieldsRaw.slice(half);
  if (infoCol1.length !== infoCol2.length) {
    infoCol2.push({ label: "", value: "" });
  }

  const saleTerms = [
    isRTL
      ? "الدفع يتم عبر المحفظة أو وسائل الدفع المتاحة حسب النظام."
      : "Payment is made via wallet or available payment methods.",
    isRTL ? "عمولة قوافل (5%)" : "Qawafel commission (5%)",
    isRTL
      ? "بعد دفع العربون، يجب استكمال الإجراءات خلال 3 أيام."
      : "After paying the deposit, procedures must be completed within 3 days.",
    isRTL
      ? "يتحمّل المشتري رسوم النقل والفحص البيطري إن وجدت."
      : "The buyer bears transport and veterinary check fees if any.",
    isRTL
      ? "لا يمكن استرجاع العربون بعد تأكيد عملية الشراء."
      : "Deposit is non-refundable after purchase confirmation.",
  ];

  const animalBadge =
    animalType === "horse"
      ? (isRTL ? "خيل" : "Horse")
      : (isRTL ? "إبل" : "Camel");
  const typeLabel = item?.is_group
    ? (isRTL ? "مجموعة" : "Group")
    : (isRTL ? "فردي" : "Single");

  const breedLabel = item?.breed || camel?.breed || null;
  const summaryParts: string[] = [];
  if (breedLabel)
    summaryParts.push(
      `${isRTL ? "السلالة" : "Breed"}: ${breedLabel}`,
    );
  if (ageValue) summaryParts.push(`${isRTL ? "العمر" : "Age"}: ${ageValue}`);
  if (birthValue) summaryParts.push(formatBirthDate(String(birthValue)));

  const reviewAvg = item?.seller_review_summary?.avg ?? item?.rating ?? 0;
  const reviewCount = item?.seller_review_summary?.count ?? 0;

  const handleShare = async () => {
    const url = window.location.href;
    const text = isRTL
      ? `عرض ${item?.title || ""}`
      : `Listing ${item?.title || ""}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: item?.title || "", text, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // cancelled
    }
  };

  return (
    <div className="bg-[#FBF9F6] text-slate-800 min-h-screen">
      {/* Mobile sticky bottom bar */}
      {price != null && (
        <div className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 shadow-[0_-4px_20px_rgba(0,0,0,0.1)] p-3 sm:hidden">
          <div className="flex items-center gap-2">
            <div className="bg-gray-100 rounded-xl px-3 py-2 shrink-0">
              <p className="text-[10px] text-gray-500 leading-tight">
                {isRTL ? "السعر" : "Price"}
              </p>
              <p className="text-base font-bold text-[#A6743C] leading-tight flex items-center gap-1">
                {fmtMoney(price)}
              </p>
            </div>
            {deposit != null && (
              <div className="bg-gray-100 rounded-xl px-3 py-2 shrink-0">
                <p className="text-[10px] text-gray-500 leading-tight">
                  {isRTL ? "العربون" : "Deposit"}
                </p>
                <p className="text-base font-bold text-[#A6743C] leading-tight flex items-center gap-1">
                  {fmtMoney(deposit)}
                </p>
              </div>
            )}
            <div className="flex-1" />
            <button
              type="button"
              onClick={handleBuyNow}
              className="px-4 py-2.5 rounded-xl font-bold text-sm transition-all disabled:opacity-50 bg-[#442518] text-white active:bg-[#442518]/80 shrink-0"
            >
              {isRTL ? "الشراء الآن" : "Buy Now"}
            </button>
          </div>
        </div>
      )}

      <div dir={isRTL ? "rtl" : "ltr"} className="bg-[#FBF9F6] min-h-screen">
        <main className="max-w-7xl mx-auto px-4 py-8 pb-28 sm:pb-8 space-y-8">
          {/* ============== HERO ============== */}
          <section className="rounded-2xl border border-[#442518]/20 bg-gradient-to-br from-[#442518] via-[#6b3d22] to-[#A6743C] p-5 sm:p-6 text-white shadow-[0_16px_40px_rgba(68,37,24,0.3)]">
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <h1 className="text-2xl sm:text-3xl font-extrabold leading-tight">
                  {item?.title || (isRTL ? "عرض مميز" : "Featured Listing")}
                </h1>
                <div className="flex items-center gap-2 flex-wrap">
                  {item?.unique_id && (
                    <span className="inline-flex px-3 py-1 rounded-full text-xs font-bold bg-white/15 border border-white/25">
                      {isRTL ? "رقم الإعلان" : "Listing No."}:{" "}
                      {item.unique_id}
                    </span>
                  )}
                  <span className="inline-flex px-3 py-1 rounded-full text-xs font-bold bg-white/15 border border-white/25">
                    {isRTL
                      ? animalType === "horse"
                        ? "الخيل"
                        : "الإبل"
                      : animalType === "horse"
                        ? "Horses"
                        : "Camels"}
                  </span>
                  {isActive && (
                    <span className="inline-flex px-3 py-1 rounded-full text-xs font-bold bg-gray-100 text-gray-700 border border-gray-200">
                      {isRTL ? "مباشر الآن" : "Live Now"}
                    </span>
                  )}
                </div>
              </div>
              {locationText && (
                <div className="inline-flex items-center gap-2 text-sm text-white/90">
                  <MapPin className="w-4 h-4 shrink-0" />
                  {locationText}
                </div>
              )}
            </div>
          </section>

          {/* ============== MAIN GRID ============== */}
          <div className="grid lg:grid-cols-3 gap-6 items-start">
            {/* ============== LEFT COLUMN ============== */}
            <div className="lg:col-span-2 space-y-6">
              {/* ---------- GALLERY ---------- */}
              <div className="bg-white rounded-2xl overflow-hidden shadow-lg">
                <div className="relative">
                  {activeImage ? (
                    <button
                      type="button"
                      onClick={() => openImageAt(activeImageIdx)}
                      className="relative w-full h-80 block cursor-zoom-in"
                    >
                      <Image
                        src={activeImage}
                        alt={item?.title || "main"}
                        fill
                        priority
                        className="object-cover"
                      />
                    </button>
                  ) : (
                    <div className="relative w-full h-80 bg-slate-100" />
                  )}
                  <div
                    className={cn(
                      "absolute top-3 flex gap-2",
                      isRTL ? "right-3" : "left-3",
                    )}
                  >
                    <span className="bg-[#A6743C] text-white px-3 py-1 rounded-xl text-sm font-bold">
                      {animalBadge}
                    </span>
                    <span className="bg-white text-[#A6743C] border px-3 py-1 rounded-xl text-sm font-bold">
                      {typeLabel}
                    </span>
                  </div>
                </div>
                {allImages.length > 1 && (
                  <div className="p-4 grid grid-cols-4 gap-3">
                    {allImages.map((url, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => openImageAt(i)}
                        className={cn(
                          "h-20 w-full rounded-lg border cursor-pointer overflow-hidden",
                          i === activeImageIdx
                            ? "border-[#442518] ring-2 ring-[#442518]/20"
                            : "border-slate-200 hover:border-slate-300",
                        )}
                      >
                        <div className="relative w-full h-20">
                          <Image
                            src={url}
                            alt={item?.title || "image"}
                            fill
                            className="object-cover"
                          />
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* ---------- DESCRIPTION ---------- */}
              {item?.description && (
                <div className="bg-white rounded-2xl p-5 border border-[#442518]/12 shadow-[0_12px_30px_rgba(68,37,24,0.08)]">
                  <h3 className="text-lg font-bold text-[#442518] mb-3">
                    {isRTL ? "الوصف" : "Description"}
                  </h3>
                  <p className="text-slate-700 leading-7">
                    {item.description}
                  </p>
                  {item?.created_at && (
                    <div className="mt-4 pt-4 border-t border-slate-100">
                      <div className="text-sm text-slate-500 mb-1">
                        {isRTL ? "تاريخ انشاء العرض" : "Listed on"}
                      </div>
                      <div className="font-semibold text-slate-800">
                        {formatCreatedAt(item.created_at, isRTL)}
                      </div>
                    </div>
                  )}
                  {(sellerName || locationText) && (
                    <div className="grid md:grid-cols-2 gap-4 text-sm text-slate-700 mt-4 pt-4 border-t border-slate-100">
                      {locationText && (
                        <div className="p-3 rounded-lg bg-gray-50">
                          <div className="text-slate-500 mb-1 flex items-center gap-1.5">
                            <MapPin className="w-4 h-4 text-[#442518] shrink-0" />
                            <span>{isRTL ? "الموقع" : "Location"}</span>
                          </div>
                          <div className="font-bold">{locationText}</div>
                        </div>
                      )}
                      {sellerName && (
                        <div className="p-3 rounded-lg bg-gray-50">
                          <div className="text-slate-500 mb-1 flex items-center gap-1.5">
                            <UserRound className="w-4 h-4 text-[#442518] shrink-0" />
                            <span>{isRTL ? "البائع" : "Seller"}</span>
                          </div>
                          <div className="font-bold">{sellerName}</div>
                        </div>
                      )}
                    </div>
                  )}
                  {hasLocation && (
                    <div className="mt-4 pt-4 border-t border-slate-100">
                      <div className="text-sm text-slate-500 mb-2 flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-[#442518] shrink-0" />
                        <span>
                          {isRTL ? "الموقع على الخريطة" : "Location on Map"}
                        </span>
                      </div>
                      <div className="overflow-hidden rounded-xl">
                        <iframe
                          title="map"
                          className="w-full h-[280px] border-0"
                          src={`https://www.google.com/maps?q=${item.lat},${item.lng}&z=12&output=embed`}
                          loading="lazy"
                          referrerPolicy="no-referrer-when-downgrade"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ---------- ANIMAL INFO ---------- */}
              {animalInfoFieldsRaw.length > 0 && (
                <div className="bg-white rounded-2xl p-5 border border-[#442518]/12 shadow-[0_12px_30px_rgba(68,37,24,0.08)]">
                  <h3 className="text-lg font-bold text-[#442518] mb-3">
                    {isRTL
                      ? animalType === "horse"
                        ? "معلومات الخيل"
                        : "معلومات الإبل"
                      : animalType === "horse"
                        ? "Horse Information"
                        : "Camel Information"}
                  </h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    {[infoCol1, infoCol2].map((rows, colIdx) => (
                      <div
                        key={colIdx}
                        className="w-full text-sm overflow-hidden bg-slate-50/30 divide-y"
                      >
                        {rows.map((field, i) => (
                          <div
                            key={i}
                            className="grid grid-cols-[minmax(120px,42%)_1fr] min-h-[52px]"
                            aria-hidden={!field.label}
                          >
                            <div className="p-3 text-slate-500">
                              {field.label || "\u00A0"}
                            </div>
                            <div className="p-3 font-bold text-slate-900">
                              {field.value || "\u00A0"}
                            </div>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ---------- DOCUMENTS ---------- */}
              {docs.length > 0 && (
                <div className="bg-white rounded-2xl border border-slate-200/60 shadow-lg p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <h3 className="text-lg font-black text-[#442518] flex items-center gap-2.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#A6743C] shadow-[0_0_0_4px_rgba(166,116,60,0.15)]" />
                      {isRTL ? "الوثائق" : "Documents"}
                    </h3>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {docs.map((doc, i) => (
                      <div
                        key={i}
                        className="relative overflow-hidden rounded-2xl border border-slate-200/80 p-3.5 sm:p-4 bg-gradient-to-b from-white to-slate-50/50 flex items-center justify-between gap-3 group hover:shadow-md transition-shadow"
                      >
                        <div
                          className={cn(
                            "absolute top-0 bottom-0 w-2 bg-gradient-to-b from-[#A6743C] to-[#8B5E2F] opacity-90",
                            isRTL ? "right-0 rounded-r-2xl" : "left-0 rounded-l-2xl",
                          )}
                        />
                        <div
                          className={cn(
                            "flex items-center gap-3 min-w-0 flex-1",
                            isRTL ? "pr-2" : "pl-2",
                          )}
                        >
                          <div className="w-8 h-8 flex items-center justify-center flex-shrink-0">
                            {doc.icon === "award" ? (
                              <Award className="w-5 h-5 stroke-[#A6743C]" />
                            ) : (
                              <FileText className="w-5 h-5 stroke-[#A6743C]" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-black text-sm text-slate-800 truncate">
                              {doc.title}
                            </p>
                            <p className="text-xs text-slate-500 truncate mt-0.5">
                              PDF —{" "}
                              {isRTL ? "عرض / فتح / تحميل" : "View / Open / Download"}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          <button
                            type="button"
                            onClick={() => openPdf(doc.url, doc.title)}
                            className="h-8 px-2.5 rounded-full border border-slate-200 bg-slate-50 hover:bg-white text-slate-700 font-bold text-xs flex items-center gap-1.5 transition-all hover:-translate-y-0.5 active:scale-95"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">
                              {isRTL ? "عرض" : "View"}
                            </span>
                          </button>
                          <a
                            href={doc.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="h-8 px-2.5 rounded-full border border-slate-200 bg-slate-50 hover:bg-white text-slate-700 font-bold text-xs flex items-center gap-1.5 transition-all hover:-translate-y-0.5 active:scale-95"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">
                              {isRTL ? "فتح" : "Open"}
                            </span>
                          </a>
                          <a
                            href={doc.url}
                            download
                            className="h-8 px-2.5 rounded-full border-0 bg-gradient-to-b from-[#A6743C] to-[#8B5E2F] text-white font-bold text-xs flex items-center gap-1.5 shadow-[0_8px_16px_rgba(166,116,60,0.22)] transition-all hover:-translate-y-0.5 active:scale-95"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">
                              {isRTL ? "تحميل" : "Download"}
                            </span>
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ---------- VIDEOS ---------- */}
              {videos.length > 0 && (
                <div className="bg-white rounded-2xl border border-slate-200/60 shadow-lg p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <h3 className="text-lg font-black text-[#442518] flex items-center gap-2.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#A6743C] shadow-[0_0_0_4px_rgba(166,116,60,0.15)]" />
                      {isRTL ? "الفيديوهات" : "Videos"}
                    </h3>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <Volume2 className="w-4 h-4" />
                      <span>
                        {videos.length === 1
                          ? isRTL
                            ? "1 فيديو"
                            : "1 Video"
                          : isRTL
                            ? `${videos.length} فيديوهات`
                            : `${videos.length} Videos`}
                      </span>
                    </div>
                  </div>
                  <div className="grid gap-4">
                    <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-black aspect-video max-h-[300px]">
                      <video
                        src={videos[0].url}
                        controls
                        playsInline
                        preload="metadata"
                        className="w-full h-full object-contain"
                        title={videos[0].title}
                      >
                        Your browser does not support the video tag.
                      </video>
                      <button
                        type="button"
                        onClick={() => setVideoFullscreen(true)}
                        title={isRTL ? "تكبير" : "Fullscreen"}
                        className={cn(
                          "absolute top-3 w-8 h-8 rounded-full bg-black/50 hover:bg-black/70 text-white flex items-center justify-center transition-all backdrop-blur-sm",
                          isRTL ? "left-3" : "right-3",
                        )}
                      >
                        <Maximize2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* ============== RIGHT SIDEBAR ============== */}
            <aside className="space-y-6 lg:sticky lg:top-4 self-start">
              <div className="space-y-6">
                {/* ---------- SUMMARY + PRICE ---------- */}
                <div className="bg-white rounded-2xl p-5 border border-[#442518]/12 shadow-[0_12px_30px_rgba(68,37,24,0.08)]">
                  <div className="flex items-center justify-between mb-2">
                    <h1 className="text-xl font-bold">
                      {item?.title || (isRTL ? "عرض مميز" : "Featured Listing")}
                    </h1>
                  </div>
                  {summaryParts.length > 0 && (
                    <div className="text-sm text-slate-600 bg-slate-50 rounded-xl border border-slate-200 px-3 py-2">
                      {summaryParts.map((part, i) => (
                        <span key={i}>
                          {i > 0 && <span> {"\u2022"} </span>}
                          <b>{part}</b>
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={handleShare}
                      className="px-3 py-2 rounded-lg bg-slate-100 text-sm hover:bg-slate-200 transition shrink-0"
                    >
                      {copied
                        ? (isRTL ? "تم النسخ" : "Copied")
                        : (isRTL ? "مشاركة" : "Share")}
                    </button>
                    {isActive && (
                      <span className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 bg-gray-100 text-gray-700 border border-gray-200">
                        {isRTL ? "نشط" : "Active"}
                      </span>
                    )}
                  </div>
                  {price != null && (
                    <div className="mt-4 grid-cols-2 gap-3 hidden sm:grid">
                      <div className="p-3 rounded-xl bg-gradient-to-br from-slate-50 to-slate-100/50 border border-slate-100">
                        <div className="text-slate-600 text-sm">
                          {isRTL ? "السعر" : "Price"}
                        </div>
                        <div className="text-2xl font-extrabold text-[#442518] flex items-center gap-1">
                          {fmtMoney(price)}
                          <span className="text-xs font-bold text-slate-500">
                            {isRTL ? "ر.س" : "SAR"}
                          </span>
                        </div>
                      </div>
                      {deposit != null && (
                        <div className="p-3 rounded-xl bg-gradient-to-br from-slate-50 to-slate-100/50 border border-slate-100">
                          <div className="text-slate-600 text-sm">
                            {isRTL ? "العربون" : "Deposit"}
                          </div>
                          <div className="text-2xl font-extrabold text-[#442518] flex items-center gap-1">
                            {fmtMoney(deposit)}
                            <span className="text-xs font-bold text-slate-500">
                              {isRTL ? "ر.س" : "SAR"}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                  <div className="hidden sm:block">
                    <button
                      type="button"
                      onClick={handleBuyNow}
                      className="mt-5 w-full px-4 py-3 rounded-xl bg-[#442518] text-white font-bold hover:bg-[#442518]/90 transition-colors"
                    >
                      {isRTL ? "الشراء الآن" : "Buy Now"}
                    </button>
                  </div>
                </div>

                {/* ---------- SALE TERMS ---------- */}
                <div className="bg-white rounded-2xl p-5 border border-[#442518]/12 shadow-[0_12px_30px_rgba(68,37,24,0.08)]">
                  <h3 className="text-lg font-bold text-[#442518] mb-2">
                    {isRTL ? "شروط البيع" : "Sale Terms"}
                  </h3>
                  <ul className="space-y-2 text-sm text-slate-700">
                    {saleTerms.map((term, i) => (
                      <li key={i} className="p-3 rounded-xl border">
                        {term}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* ---------- RATINGS ---------- */}
                <div className="bg-white rounded-2xl p-5 shadow">
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <h3 className="font-bold text-[#442518]">
                      {isRTL ? "التقييمات" : "Ratings"}
                    </h3>
                    <button
                      type="button"
                      className="p-1.5 rounded-full text-slate-500 hover:text-[#442518] hover:bg-[#442518]/10 transition-colors"
                      aria-label={
                        isRTL ? "كيفية التقييم" : "How to rate"
                      }
                    >
                      <Info className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 mb-4">
                    <div className="flex items-center gap-2">
                      <div className="flex gap-0.5 text-2xl" dir="ltr">
                        {[0, 1, 2, 3, 4].map((star) => (
                          <span
                            key={star}
                            className={
                              star < Math.round(reviewAvg)
                                ? "text-amber-400"
                                : "text-slate-300"
                            }
                          >
                            ★
                          </span>
                        ))}
                      </div>
                      <span className="font-bold text-slate-800">
                        {typeof reviewAvg === "number"
                          ? reviewAvg.toFixed(1)
                          : "0.0"}
                      </span>
                    </div>
                    <span className="text-sm text-slate-600">
                      {isRTL ? "عدد التقييمات" : "Reviews"}
                      {" ("}
                      {reviewCount}
                      {")"}
                    </span>
                  </div>
                  <p className="text-sm text-slate-500 py-4">
                    {isRTL
                      ? "لا يوجد تقييمات بعد"
                      : "No reviews yet"}
                  </p>
                </div>
              </div>
            </aside>
          </div>
        </main>
      </div>

      {/* ---------- PDF MODAL ---------- */}
      {pdfModalOpen && selectedPdf && (
        <BaseModal
          isOpen={pdfModalOpen}
          onClose={() => setPdfModalOpen(false)}
          title={selectedPdf.title}
        >
          <PdfViewer fileUrl={selectedPdf.url} fileName={selectedPdf.title} />
        </BaseModal>
      )}

      {/* ---------- IMAGE LIGHTBOX ---------- */}
      {lightboxOpen && (
        <BaseModal
          isOpen={lightboxOpen}
          onOpenChange={setLightboxOpen}
          size="full"
          contentClassName="p-0 bg-transparent"
        >
          <div className="fixed inset-0 bg-black/90 overflow-hidden">
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              className="absolute top-4 right-4 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-white/15"
              aria-label={isRTL ? "إغلاق" : "Close"}
            >
              <X className="h-5 w-5" />
            </button>

            {allImages.length > 1 ? (
              <>
                <button
                  type="button"
                  onClick={goPrevImage}
                  className="absolute left-3 top-1/2 z-10 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-white/15"
                  aria-label={isRTL ? "السابق" : "Previous"}
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button
                  type="button"
                  onClick={goNextImage}
                  className="absolute right-3 top-1/2 z-10 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-white/15"
                  aria-label={isRTL ? "التالي" : "Next"}
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              </>
            ) : null}

            <div className="flex h-full flex-col items-center justify-center p-0 pt-16 pb-24">
              <img
                src={activeImage}
                alt={item?.title || "preview"}
                className="w-auto max-w-[92vw] rounded-2xl object-contain shadow-[0_24px_80px_rgba(0,0,0,0.55)]"
                style={{
                  maxHeight:
                    allImages.length > 1
                      ? "calc(100vh - 180px)"
                      : "calc(100vh - 110px)",
                }}
              />
            </div>

            {allImages.length > 1 ? (
              <div className="absolute inset-x-0 bottom-0 border-t border-white/10 bg-black/60 backdrop-blur">
                <div className="mx-auto max-w-5xl px-4 py-3 overflow-x-auto">
                  <div className="flex items-center gap-2">
                    {allImages.map((src, i) => {
                      const active = i === activeImageIdx;
                      return (
                        <button
                          key={src + i}
                          type="button"
                          onClick={() => setActiveImageIdx(i)}
                          className={cn(
                            "relative h-14 w-20 flex-none overflow-hidden rounded-lg border transition",
                            active
                              ? "border-white"
                              : "border-white/20 hover:border-white/40",
                          )}
                          aria-label={`${i + 1}`}
                        >
                          <img
                            src={src}
                            alt={`${item?.title || "image"} ${i + 1}`}
                            className="h-full w-full object-cover"
                          />
                          {active ? (
                            <span className="absolute inset-0 ring-2 ring-white/40" />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </BaseModal>
      )}

      {/* ---------- VIDEO FULLSCREEN ---------- */}
      {videoFullscreen && (
        <BaseModal
          isOpen={videoFullscreen}
          onClose={() => setVideoFullscreen(false)}
          title=""
        >
          <div className="relative w-full h-[80vh] bg-black rounded-xl overflow-hidden">
            <video
              src={videos[0]?.url}
              controls
              autoPlay
              className="w-full h-full object-contain"
            />
          </div>
        </BaseModal>
      )}

      {/* ---------- PURCHASE (BUY NOW) ---------- */}
      {purchaseOpen && (
        <BaseModal
          isOpen={purchaseOpen}
          onClose={() => setPurchaseOpen(false)}
          title={isRTL ? "دفع العربون" : "Pay Deposit"}
        >
          <PaymentMethodSelector
            amount={deposit ?? price ?? 0}
            paymentParams={{
              payment_purpose: "buy_offer",
              offer_id: item.id,
              payment_type: "deposit",
            }}
            onSuccess={() => setPurchaseOpen(false)}
          />
        </BaseModal>
      )}
    </div>
  );
}