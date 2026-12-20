"use client";

import { useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { ArrowLeft, ArrowRight, ExternalLink, FileText, MapPin, Play } from "lucide-react";
import PdfViewer from "@/components/viewers/PdfViewer";
import { BaseModal } from "@/components/modal";
import Money from "@/components/ui/Money";
import { parseMoneyValue } from "@/lib/moneyParse";
import { formatCamelAnimalAgeForDisplay } from "@/lib/camelAnimalAge";
import { camelTypeLabel } from "@/lib/camelTypeOptions";
import { isValidLatLng, parseCoord } from "@/lib/coordinates";
import { googleMapsLinkUrl } from "@/lib/serviceGeo";

interface Props {
  item: any;
  onBack: () => void;
}

type DetailRow = { key: string; label: string; value: ReactNode };

type PreparedVideo = { key: string; kind: "youtube" | "file" | "link"; src: string };

/** API fields may arrive as plain strings or as `{ name }` / `{ label }` objects. */
function toDisplayText(raw: unknown, sep: string): string | null {
  if (raw == null) return null;
  if (typeof raw === "string" || typeof raw === "number") {
    const s = String(raw).trim();
    return s || null;
  }
  if (Array.isArray(raw)) {
    const parts = raw.map((part) => toDisplayText(part, sep)).filter(Boolean);
    return parts.length ? parts.join(sep) : null;
  }
  if (typeof raw === "object") {
    const o = raw as Record<string, unknown>;
    return toDisplayText(o.name ?? o.label ?? o.title ?? null, sep);
  }
  return null;
}

const DIRECT_VIDEO_RE = /\.(mp4|webm|mov|m4v|ogv|ogg)([?#]|$)/i;

/** Normalizes a video entry (string or `{ url }`) to an http(s) URL; offer video links are free text. */
function toHttpUrl(raw: unknown): string | null {
  const value =
    typeof raw === "string"
      ? raw
      : raw && typeof raw === "object"
        ? String((raw as Record<string, unknown>).url ?? "")
        : "";
  let s = value.trim();
  if (!s) return null;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) {
    if (/\s/.test(s) || !s.includes(".")) return null;
    s = `https://${s.replace(/^\/+/, "")}`;
  }
  try {
    const u = new URL(s);
    return u.protocol === "http:" || u.protocol === "https:" ? u.href : null;
  } catch {
    return null;
  }
}

/** youtube.com/watch?v=, youtu.be/, youtube.com/shorts|embed|live/ → embed URL. */
function youtubeEmbedUrl(url: string): string | null {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  const host = u.hostname.toLowerCase().replace(/^(www\.|m\.)/, "");
  let id: string | null = null;
  if (host === "youtu.be") {
    id = u.pathname.split("/")[1] || null;
  } else if (host === "youtube.com" || host.endsWith(".youtube.com")) {
    if (u.pathname === "/watch") id = u.searchParams.get("v");
    else id = u.pathname.match(/^\/(?:shorts|embed|live)\/([^/?#]+)/)?.[1] ?? null;
  }
  return id && /^[A-Za-z0-9_-]{6,20}$/.test(id) ? `https://www.youtube.com/embed/${id}` : null;
}

function DetailsGrid({ rows }: { rows: DetailRow[] }) {
  if (!rows.length) return null;
  return (
    <dl className="grid md:grid-cols-2 md:gap-x-6 text-sm">
      {rows.map((row) => (
        <div
          key={row.key}
          className="grid grid-cols-[minmax(110px,40%)_1fr] items-start gap-3 py-3 border-b border-slate-200/70"
        >
          <dt className="text-slate-500">{row.label}</dt>
          <dd className="font-bold text-slate-900 break-words min-w-0">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-[#EFEAE2] bg-[#F4EFE9]/40 p-4 sm:p-5">
      <h3 className="text-base font-bold text-[#442518] mb-1">{title}</h3>
      {children}
    </section>
  );
}

export default function DashboardOfferDetail({ item, onBack }: Props) {
  const lang = useLocale();
  const isRTL = lang === "ar";
  const t = useTranslations("DASHBOARD.LISTINGS");
  const tCamel = useTranslations("SINGLE_AUCTION.CAMEL_DETAILS");
  const tInfo = useTranslations("SINGLE_AUCTION.INFO");
  const tDocs = useTranslations("SINGLE_AUCTION.DOCUMENTS");
  const tVideos = useTranslations("SINGLE_AUCTION.VIDEOS");
  const tFilters = useTranslations("AUCTIONS_FILTERS");
  const tMaps = useTranslations("SERVICE_DETAIL_MODAL");

  const [selectedPdf, setSelectedPdf] = useState<{ url: string; title: string } | null>(null);
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  if (!item) return null;

  const listSep = isRTL ? "، " : ", ";
  const text = (raw: unknown) => toDisplayText(raw, listSep);

  const statusColors: Record<string, string> = {
    active: "bg-[#A6743C] text-white",
    sold: "bg-slate-600 text-white",
    pending: "bg-amber-500 text-white",
    inactive: "bg-slate-400 text-white",
    paused: "bg-slate-400 text-white",
    rejected: "bg-rose-600 text-white",
  };
  const statusLabelKeys: Record<string, string> = {
    active: "status_active",
    sold: "status_sold",
    pending: "status_pending",
    inactive: "status_inactive",
    paused: "status_paused",
    rejected: "status_rejected",
  };

  const status = String(item?.status || "").toLowerCase();
  const statusLabel = statusLabelKeys[status] ? t(statusLabelKeys[status] as any) : item?.status;

  // Gregorian calendar + Latin digits in both locales (ar-SA would render Hijri dates).
  const dateLocale = `${isRTL ? "ar" : "en"}-u-ca-gregory-nu-latn`;
  const dateOptions: Intl.DateTimeFormatOptions = { year: "numeric", month: "long", day: "numeric" };
  const formatDate = (raw: unknown): string | null => {
    if (!raw) return null;
    const value = String(raw).trim();
    // Date-only values ("2020-05-01") parse as UTC midnight; format them in UTC so they don't shift a day.
    const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
    const d = new Date(dateOnly || value.includes("T") ? value : value.replace(" ", "T"));
    if (Number.isNaN(d.getTime())) return value;
    return new Intl.DateTimeFormat(
      dateLocale,
      dateOnly ? { ...dateOptions, timeZone: "UTC" } : dateOptions,
    ).format(d);
  };

  const mainImage = (() => {
    const files = item?.files;
    if (Array.isArray(files)) {
      const f = files.find((f: any) => f.collection_name === "main_image");
      if (f?.url) return f.url;
    }
    return item?.main_image?.url || item?.media_files?.main_image?.url || "";
  })();

  const additionalImages: string[] = (() => {
    const files = item?.files;
    if (Array.isArray(files)) {
      return files
        .filter((f: any) => f.collection_name === "additional_images" && f.url)
        .map((f: any) => f.url);
    }
    const imgs: string[] = [];
    if (item?.additional_images?.length) {
      item.additional_images.forEach((img: any) => { if (img?.url) imgs.push(img.url); });
    }
    if (item?.media_files?.additional_images?.length) {
      item.media_files.additional_images.forEach((img: any) => { if (img?.url) imgs.push(img.url); });
    }
    return imgs;
  })();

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

  // Videos: `item.videos` holds free-text links (YouTube or anything else); uploaded files are direct media.
  const videos: PreparedVideo[] = (() => {
    const list: PreparedVideo[] = [];
    const seen = new Set<string>();
    const add = (raw: unknown, isUploadedFile: boolean) => {
      const url = toHttpUrl(raw);
      if (!url || seen.has(url)) return;
      seen.add(url);
      const embed = youtubeEmbedUrl(url);
      if (embed) list.push({ key: url, kind: "youtube", src: embed });
      else if (isUploadedFile || DIRECT_VIDEO_RE.test(url)) list.push({ key: url, kind: "file", src: url });
      else list.push({ key: url, kind: "link", src: url });
    };
    if (Array.isArray(item?.videos)) item.videos.forEach((v: unknown) => add(v, false));
    if (Array.isArray(item?.files)) {
      item.files
        .filter((f: any) => f?.collection_name === "video")
        .forEach((f: any) => add(f?.url, true));
    }
    const mediaVideo = item?.media_files?.video;
    if (Array.isArray(mediaVideo)) mediaVideo.forEach((v: unknown) => add(v, true));
    else if (mediaVideo) add(mediaVideo, true);
    return list;
  })();
  const playableVideos = videos.filter((v) => v.kind !== "link");
  const videoLinks = videos.filter((v) => v.kind === "link");

  const price = parseMoneyValue(item?.total_price) ?? parseMoneyValue(item?.price);
  const camel = item?.camel || null;

  // Location: show the place (state/city, country) and keep coordinates only as a map link.
  const placeText =
    [text(item?.state) || text(item?.city), text(item?.country)].filter(Boolean).join(listSep) ||
    text(item?.location);
  const lat = parseCoord(item?.lat);
  const lng = parseCoord(item?.lng);
  const mapUrl = lat != null && lng != null && isValidLatLng(lat, lng) ? googleMapsLinkUrl(lat, lng) : null;
  const locationValue: ReactNode =
    placeText || mapUrl ? (
      <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {placeText && (
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-[#A6743C] shrink-0" />
            {placeText}
          </span>
        )}
        {mapUrl && (
          <a
            href={mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#A6743C] hover:text-[#442518] underline underline-offset-2"
          >
            {!placeText && <MapPin className="w-3.5 h-3.5 shrink-0" />}
            {tMaps("open_in_maps")}
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          </a>
        )}
      </span>
    ) : null;

  const animalTypeRaw = String(item?.animal_type || "").trim().toLowerCase();
  const animalTypeLabel = animalTypeRaw === "camel" ? tFilters("animal_type.camel") : text(item?.animal_type);

  const getCamelTypeLabel = (raw: unknown): string | null =>
    camelTypeLabel(raw, tFilters, "type.") || null;

  const getGenderLabel = (raw: unknown): string | null => {
    const g = String(raw || "").trim().toLowerCase();
    if (!g) return null;
    if (g === "male") return tCamel("gender_male");
    if (g === "female") return tCamel("gender_female");
    return tCamel("gender_unknown");
  };

  const pushRow = (rows: DetailRow[], key: string, label: string, value: ReactNode) => {
    if (value == null || value === "") return;
    rows.push({ key, label, value });
  };

  const offerRows: DetailRow[] = [];
  if (price != null) {
    pushRow(offerRows, "price", t("price"), (
      <Money value={price} className="inline-flex items-center gap-1 text-[#442518]" />
    ));
  }
  pushRow(offerRows, "animal_type", t("filter_animal_type_label"), animalTypeLabel);
  pushRow(offerRows, "breed", t("edit.fields.breed"), text(item?.breed));
  pushRow(offerRows, "age_category", t("edit.fields.age_category"), formatCamelAnimalAgeForDisplay(item?.age_category));
  pushRow(offerRows, "location", tInfo("location_label"), locationValue);
  pushRow(offerRows, "created_at", t("details.created_at"), formatDate(item?.created_at));
  pushRow(offerRows, "updated_at", t("details.updated_at"), formatDate(item?.updated_at));

  const camelRows: DetailRow[] = [];
  if (camel) {
    const camelGroup = item?.camel_group || {};
    pushRow(camelRows, "name", t("edit.fields.animal_name"), text(camel.name));
    pushRow(camelRows, "gender", tCamel("gender"), getGenderLabel(camel.gender));
    pushRow(camelRows, "type", t("edit.fields.type"), getCamelTypeLabel(camel.type));
    pushRow(camelRows, "breed", t("edit.fields.breed"), text(camel.breed) || text(camelGroup.breed));
    pushRow(camelRows, "color", t("edit.fields.color"), text(camel.animal_color));
    pushRow(camelRows, "age_category", t("edit.fields.age_category"), formatCamelAnimalAgeForDisplay(camel.animal_age));
    pushRow(camelRows, "date_of_birth", t("edit.fields.date_of_birth"), formatDate(camel.date_of_birth));
    const height = text(camel.height);
    pushRow(camelRows, "height", t("edit.fields.height"), height ? tCamel("height_with_unit", { value: height }) : null);
    const weight = text(camel.weight);
    pushRow(camelRows, "weight", t("details.weight"), weight ? t("details.weight_with_unit", { value: weight }) : null);
    pushRow(camelRows, "father_name", t("edit.fields.father_name"), text(camel.father_name));
    pushRow(camelRows, "mother_name", t("edit.fields.mother_name"), text(camel.mother_name));
    pushRow(camelRows, "mother_father_name", t("edit.fields.mother_father_name"), text(camel.mother_father_name));
    pushRow(camelRows, "group_count", t("edit.fields.group_count"), text(camel.group_count ?? camelGroup.count));
    pushRow(camelRows, "additional_services", t("edit.fields.additional_services"), text(camel.additional_services));
  }

  const openPdf = (url: string, title: string) => {
    setSelectedPdf({ url, title });
    setPdfModalOpen(true);
  };

  const documents = [
    { url: getFileUrl("medical_exam_certificate"), title: tDocs("medical") },
    { url: getFileUrl("info_certificate"), title: tDocs("info") },
    { url: getFileUrl("owner_document"), title: tDocs("owner") },
  ].filter((doc): doc is { url: string; title: string } => !!doc.url);

  return (
    <div className="space-y-5" dir={isRTL ? "rtl" : "ltr"}>
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#442518] transition-colors"
      >
        {isRTL ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
        {t("back_to_list")}
      </button>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="p-5 sm:p-6 space-y-6">

          <header className="space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-tight">
                {item.title || "—"}
              </h1>
              {statusLabel && (
                <span className={`shrink-0 px-3 py-1 rounded-full text-xs font-bold ${statusColors[status] || "bg-slate-200 text-slate-600"}`}>
                  {statusLabel}
                </span>
              )}
            </div>
            {item.unique_id && (
              <p className="text-sm text-slate-500">
                {t("card.offer_number_label")}:{" "}
                <span className="font-bold text-slate-700" dir="ltr">{item.unique_id}</span>
              </p>
            )}
          </header>

          {item.description && (
            <Section title={t("description")}>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line pt-2">{item.description}</p>
            </Section>
          )}

          {offerRows.length > 0 && (
            <Section title={t("edit.sections.offer_details")}>
              <DetailsGrid rows={offerRows} />
            </Section>
          )}

          {camelRows.length > 0 && (
            <Section title={tCamel("title")}>
              <DetailsGrid rows={camelRows} />
            </Section>
          )}

          {mainImage && (
            <div>
              <h3 className="text-base font-bold text-[#442518] mb-3">{t("edit.fields.main_image")}</h3>
              <button
                type="button"
                className="relative block w-full max-w-md h-[250px] rounded-xl overflow-hidden border border-slate-200 cursor-zoom-in hover:opacity-90 transition"
                onClick={() => setPreviewImage(mainImage)}
              >
                <Image src={mainImage} alt={item.title || "offer"} fill className="object-cover" />
              </button>
            </div>
          )}

          {additionalImages.length > 0 && (
            <div>
              <h3 className="text-base font-bold text-[#442518] mb-3">{t("edit.fields.gallery")}</h3>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                {additionalImages.map((url: string, i: number) => (
                  <button
                    key={i}
                    type="button"
                    className="relative h-[100px] rounded-lg overflow-hidden border border-slate-200 cursor-zoom-in hover:opacity-90 transition"
                    onClick={() => setPreviewImage(url)}
                  >
                    <Image src={url} alt={`${item.title || "offer"} ${i + 1}`} fill className="object-cover" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {videos.length > 0 && (
            <div>
              <h3 className="text-base font-bold text-[#442518] mb-3">{tVideos("title")}</h3>
              {playableVideos.length > 0 && (
                <div className="grid gap-4 sm:grid-cols-2">
                  {playableVideos.map((v, i) => (
                    <div
                      key={v.key}
                      className="w-full aspect-video rounded-xl overflow-hidden border border-slate-200 bg-black"
                    >
                      {v.kind === "youtube" ? (
                        <iframe
                          src={v.src}
                          title={tVideos("thumb_alt", { id: i + 1 })}
                          className="w-full h-full"
                          allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          referrerPolicy="strict-origin-when-cross-origin"
                          loading="lazy"
                          allowFullScreen
                        />
                      ) : (
                        <video
                          src={v.src}
                          title={tVideos("thumb_alt", { id: i + 1 })}
                          controls
                          playsInline
                          preload="metadata"
                          className="w-full h-full object-contain"
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}
              {videoLinks.length > 0 && (
                <ul className={`flex flex-col gap-2 ${playableVideos.length > 0 ? "mt-4" : ""}`}>
                  {videoLinks.map((v) => (
                    <li key={v.key} className="min-w-0">
                      <a
                        href={v.src}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex max-w-full items-center gap-2 px-4 py-2.5 border border-[#EFEAE2] bg-[#F4EFE9]/50 rounded-xl text-sm font-medium text-[#442518] hover:bg-[#F4EFE9] transition"
                      >
                        <Play className="w-4 h-4 shrink-0" />
                        <span className="truncate" dir="ltr">{v.src.replace(/^https?:\/\/(www\.)?/i, "")}</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {documents.length > 0 && (
            <div>
              <h3 className="text-base font-bold text-[#442518] mb-3">{tDocs("title")}</h3>
              <div className="flex flex-wrap gap-3">
                {documents.map((doc) => (
                  <button
                    key={doc.title}
                    type="button"
                    onClick={() => openPdf(doc.url, doc.title)}
                    className="flex items-center gap-2 px-4 py-2.5 border border-[#EFEAE2] bg-[#F4EFE9]/50 rounded-xl text-sm font-medium text-[#442518] hover:bg-[#F4EFE9] transition"
                  >
                    <FileText className="w-4 h-4" />
                    {doc.title}
                  </button>
                ))}
              </div>
            </div>
          )}

        </div>
      </div>

      {pdfModalOpen && selectedPdf && (
        <BaseModal isOpen={pdfModalOpen} onClose={() => setPdfModalOpen(false)} title={selectedPdf.title}>
          <PdfViewer fileUrl={selectedPdf.url} fileName={selectedPdf.title} />
        </BaseModal>
      )}

      {previewImage && (
        <BaseModal isOpen={!!previewImage} onClose={() => setPreviewImage(null)} title="">
          <div className="relative w-full h-[60vh]">
            <Image src={previewImage} alt={item.title || "preview"} fill className="object-contain" />
          </div>
        </BaseModal>
      )}
    </div>
  );
}
