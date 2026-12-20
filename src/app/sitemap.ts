import type { MetadataRoute } from "next";

import { siteConfig } from "@/config/site.config";
import { routing } from "@/i18n/routing";

const API_BASE_URL = process.env.NEXT_PUBLIC_BASE_URL as string | undefined;
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || siteConfig.url) as string;

type CursorMeta = {
  next_cursor?: string | null;
};

async function fetchPaged<T>(
  url: string,
): Promise<{ data: T[]; meta?: CursorMeta }> {
  const res = await fetch(url, {
    method: "GET",
    headers: { Accept: "application/json" },
    next: { revalidate: 3600 },
  });

  if (!res.ok) {
    throw new Error(`Sitemap fetch failed (${res.status}) for ${url}`);
  }

  const json = await res.json();
  return {
    data: (json?.data?.data ?? []) as T[],
    meta: (json?.data?.meta ?? undefined) as CursorMeta | undefined,
  };
}

async function fetchAllWithCursor<T>(
  urlFactory: (cursor?: string | null) => string,
  {
    perPage = 100,
    maxPages = 10,
  }: { perPage?: number; maxPages?: number } = {},
): Promise<T[]> {
  const all: T[] = [];
  let cursor: string | null | undefined = null;

  for (let i = 0; i < maxPages; i++) {
    const url = urlFactory(cursor);
    const { data, meta } = await fetchPaged<T>(url);
    all.push(...data);
    cursor = meta?.next_cursor ?? null;
    if (!cursor) break;
  }

  return all;
}

function toIsoDate(value: unknown): string {
  const d = value ? new Date(String(value)) : new Date();
  return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

function makeMultilingualEntries(
  path: string,
  opts?: Omit<MetadataRoute.Sitemap[number], "url" | "alternates">,
): MetadataRoute.Sitemap {
  const locales = routing.locales;
  return locales.map((lang) => {
    // If path is empty, we just use /lang (e.g., /ar). Otherwise /lang/path
    const urlPath = path === "" ? `/${lang}` : `/${lang}${path}`;
    const url = new URL(urlPath, SITE_URL).toString();

    const alternates = {
      languages: locales.reduce(
        (acc, l) => {
          const altPath = path === "" ? `/${l}` : `/${l}${path}`;
          acc[l] = new URL(altPath, SITE_URL).toString();
          return acc;
        },
        {} as Record<string, string>,
      ),
    };

    return {
      url,
      alternates,
      ...opts,
    };
  });
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPaths = [
    "",
    "/camels",
    "/auctions",
    "/camels/auctions",
    "/annual-auctions",
    "/contact",
    "/faqs",
    "/privacy",
    "/term-conditions",
    "/services/medical",
    "/services/transport",
    "/services/products",
  ];

  const staticEntries: MetadataRoute.Sitemap = staticPaths.flatMap((path) =>
    makeMultilingualEntries(path, {
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: path === "" ? 1 : 0.7,
    }),
  );

  if (!API_BASE_URL) {
    return staticEntries;
  }

  type Offer = {
    id?: string | number;
    updated_at?: string;
    created_at?: string;
  };
  type Auction = {
    id?: string | number;
    updated_at?: string;
    created_at?: string;
  };
  type GroupAuction = {
    id?: string | number;
    updated_at?: string;
    created_at?: string;
    auction_start_date?: string;
    auction_end_date?: string;
    subscription_start_date?: string | null;
    subscription_end_date?: string | null;
  };

  type SingleAuction = {
    id?: string | number;
    updated_at?: string;
    created_at?: string;
  };

  const perPage = 100;

  let camelOffers: Offer[] = [];
  let camelAuctions: Auction[] = [];
  let groupAuctions: GroupAuction[] = [];
  let singleAuctions: SingleAuction[] = [];

  try {
    const [
      offersResult,
      auctionsResult,
      groupResult,
      singleResult,
    ] = await Promise.allSettled([
      fetchAllWithCursor<Offer>(
        (cursor) => {
          const params = new URLSearchParams();
          params.set("per_page", String(perPage));
          params.set("animal_type", "camel");
          if (cursor) params.set("cursor", cursor);
          else params.set("page", "1");
          return `${API_BASE_URL}/user/offers?${params.toString()}`;
        },
        { perPage, maxPages: 10 },
      ),
      fetchAllWithCursor<Auction>(
        (cursor) => {
          const params = new URLSearchParams();
          params.set("per_page", String(perPage));
          params.set("animal_type", "camel");
          if (cursor) params.set("cursor", cursor);
          else params.set("page", "1");
          return `${API_BASE_URL}/user/auctions?${params.toString()}`;
        },
        { perPage, maxPages: 10 },
      ),
      fetchAllWithCursor<GroupAuction>(
        (cursor) => {
          const params = new URLSearchParams();
          params.set("per_page", String(perPage));
          if (cursor) params.set("cursor", cursor);
          else params.set("page", "1");
          return `${API_BASE_URL}/user/group-auctions?${params.toString()}`;
        },
        { perPage, maxPages: 10 },
      ),
      fetchAllWithCursor<SingleAuction>(
        (cursor) => {
          const params = new URLSearchParams();
          params.set("per_page", String(perPage));
          if (cursor) params.set("cursor", cursor);
          else params.set("page", "1");
          return `${API_BASE_URL}/user/single-auctions?${params.toString()}`;
        },
        { perPage, maxPages: 10 },
      ),
    ]);

    camelOffers = offersResult.status === "fulfilled" ? offersResult.value : [];
    camelAuctions = auctionsResult.status === "fulfilled" ? auctionsResult.value : [];
    groupAuctions = groupResult.status === "fulfilled" ? groupResult.value : [];
    singleAuctions = singleResult.status === "fulfilled" ? singleResult.value : [];
  } catch (err) {
    console.error("Error fetching sitemap data:", err);
  }

  const offerEntries: MetadataRoute.Sitemap = [
    ...camelOffers
      .filter((o) => o?.id)
      .flatMap((o) =>
        makeMultilingualEntries(`/camels/${o.id}`, {
          lastModified: toIsoDate(o.updated_at ?? o.created_at),
          changeFrequency: "daily",
          priority: 0.6,
        }),
      ),
  ];

  const auctionEntries: MetadataRoute.Sitemap = [
    ...camelAuctions
      .filter((a) => a?.id)
      .flatMap((a) =>
        makeMultilingualEntries(`/camels/auctions/${a.id}`, {
          lastModified: toIsoDate(a.updated_at ?? a.created_at),
          changeFrequency: "daily",
          priority: 0.6,
        }),
      ),
  ];

  const annualAuctionEntries: MetadataRoute.Sitemap = groupAuctions
    .filter((a) => a?.id)
    .flatMap((a) => {
      const lastModified = toIsoDate(
        a.updated_at ??
          a.created_at ??
          a.auction_end_date ??
          a.auction_start_date ??
          a.subscription_end_date ??
          a.subscription_start_date,
      );

      const base = `/annual-auctions/${a.id}`;
      return [
        ...makeMultilingualEntries(base, {
          lastModified,
          changeFrequency: "daily",
          priority: 0.7,
        }),
        ...makeMultilingualEntries(`${base}/live`, {
          lastModified,
          changeFrequency: "hourly",
          priority: 0.8,
        }),
        ...makeMultilingualEntries(`${base}/results`, {
          lastModified,
          changeFrequency: "weekly",
          priority: 0.5,
        }),
      ];
    });

  const singleAuctionEntries: MetadataRoute.Sitemap = singleAuctions
    .filter((a) => a?.id)
    .flatMap((a) =>
      makeMultilingualEntries(`/annual-item/${a.id}`, {
        lastModified: toIsoDate(a.updated_at ?? a.created_at),
        changeFrequency: "daily",
        priority: 0.6,
      }),
    );

  return [
    ...staticEntries,
    ...offerEntries,
    ...auctionEntries,
    ...annualAuctionEntries,
    ...singleAuctionEntries,
  ];
}
