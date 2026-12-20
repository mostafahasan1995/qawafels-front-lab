import type { MetadataRoute } from "next";

import { siteConfig } from "@/config/site.config";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || siteConfig.url;

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/_next/",
          "/*/dashboard/",
          "/*/auth/",
          "/*/sharing/",
          "/*?*sort=",
          "/*?*filter=",
          "/*?*page=",
        ],
      },
      {
        userAgent: "Googlebot",
        allow: "/",
        disallow: [
          "/api/",
          "/_next/",
          "/*/dashboard/",
          "/*/auth/",
          "/*/sharing/",
        ],
      },
      {
        userAgent: "Googlebot-Image",
        allow: ["/images/", "/logo.png", "/favicon.ico"],
      },
      {
        userAgent: "Bingbot",
        allow: "/",
        disallow: [
          "/api/",
          "/_next/",
          "/*/dashboard/",
          "/*/auth/",
          "/*/sharing/",
        ],
      },
    ],
    host: siteUrl,
    sitemap: new URL("/sitemap.xml", siteUrl).toString(),
  };
}
