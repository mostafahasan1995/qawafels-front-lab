import axios from "axios";
import { endpoints } from "@/actions/api-endpoints";
import { API_BASE_URL } from "@/lib/axios";

export type ReviewableType =
  | "medical_service"
  | "transport_service"
  | "product";

export type PublicReviewItem = {
  reviewer: string;
  rating: string;
  comment: string;
  date: string;
};

function extractReviewsList(payload: unknown): unknown[] {
  if (payload == null) return [];
  if (Array.isArray(payload)) return payload;
  if (typeof payload !== "object") return [];
  const o = payload as Record<string, unknown>;
  if (Array.isArray(o.data)) return o.data;
  if (Array.isArray(o.reviews)) return o.reviews;
  const inner = o.data;
  if (inner && typeof inner === "object" && !Array.isArray(inner)) {
    const d2 = (inner as Record<string, unknown>).data;
    if (Array.isArray(d2)) return d2;
  }
  return [];
}

function normalizeReviewItem(raw: unknown): PublicReviewItem | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  return {
    reviewer: String(o.reviewer ?? "").trim() || "—",
    rating: String(o.rating ?? "").trim(),
    comment: String(o.comment ?? "").trim(),
    date: String(o.date ?? "").trim(),
  };
}

export async function fetchPublicReviews(params: {
  reviewable_id: string;
  reviewable_type: ReviewableType;
  per_page?: number;
  token?: string | null;
  lang: string;
}): Promise<PublicReviewItem[]> {
  const res = await axios.get(`${API_BASE_URL}${endpoints.publicReviews}`, {
    params: {
      reviewable_id: params.reviewable_id,
      reviewable_type: params.reviewable_type,
      per_page: params.per_page ?? 20,
    },
    headers: {
      Accept: "application/json",
      "Accept-Language": params.lang,
      lang: params.lang,
      ...(params.token ? { Authorization: `Bearer ${params.token}` } : {}),
    },
    // Must be false: with `include`, browsers reject CORS when the API sends
    // `Access-Control-Allow-Origin: *`. Auth uses Bearer only here.
    withCredentials: false,
  });

  const list = extractReviewsList(res.data);
  const out: PublicReviewItem[] = [];
  for (const item of list) {
    const r = normalizeReviewItem(item);
    if (r) out.push(r);
  }
  return out;
}

export async function submitPublicReview(params: {
  reviewable_id: string;
  reviewable_type: ReviewableType;
  rating: number;
  comment?: string;
  token: string;
  lang: string;
}): Promise<void> {
  const rating = Math.min(5, Math.max(1, Math.round(params.rating)));
  await axios.post(
    `${API_BASE_URL}${endpoints.publicReviews}`,
    {
      reviewable_id: params.reviewable_id,
      reviewable_type: params.reviewable_type,
      rating,
      ...(params.comment != null && params.comment.trim() !== ""
        ? { comment: params.comment.trim() }
        : {}),
    },
    {
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "Accept-Language": params.lang,
        lang: params.lang,
        Authorization: `Bearer ${params.token}`,
      },
      withCredentials: false,
    },
  );
}
