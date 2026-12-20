const createNextIntlPlugin = require("next-intl/plugin");

/** @type {import('next').NextConfig} */
const nextConfig = {
    output: "standalone",
  experimental: {
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },

  async headers() {
    return [
      {
        source: "/manifest/:path*",
        headers: [{ key: "Content-Type", value: "application/manifest+json" }],
      },
    ];
  },
  images: {
    // The image optimizer's server-to-server fetches to the storage host are
    // rejected ("upstream response is invalid"), breaking all optimized images.
    // Serve raw URLs instead — browsers fetch storage directly.
    unoptimized: true,
    remotePatterns: [
      { protocol: "http", hostname: "localhost" },
      { protocol: "https", hostname: "cnn-arabic-images.cnn.io" },
      { protocol: "https", hostname: "endpoint-dev.diriw.com" },
      { protocol: "https", hostname: "endpoint.qawafel.sa" },
      { protocol: "https", hostname: "api.qawafel.sa" },
      { protocol: "https", hostname: "dev-endpoint.qawafel.sa" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      { protocol: "https", hostname: "bay2t.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "truck1-eg.com" },
      { protocol: "https", hostname: "source.unsplash.com" },
      { protocol: "https", hostname: "encrypted-tbn0.gstatic.com" },
      { protocol: "https", hostname: "cdn-icons-png.flaticon.com" },
      { protocol: "https", hostname: "www.truck1-eg.com" },
      { protocol: "https", hostname: "png.pngtree.com" },
      { protocol: "https", hostname: "www.aljazeera.net" },
      { protocol: "https", hostname: "m.gomhuriaonline.com" },
      { protocol: "https", hostname: "judayerums.wordpress.com" },
      { protocol: "https", hostname: "img.youtube.com" },
      { protocol: "https", hostname: "alarablabs.com" },
      { protocol: "https", hostname: "sta.sa" },
      { protocol: "https", hostname: "marketplace.canva.com" },
      { protocol: "https", hostname: "vid.alarabiya.net" },
      { protocol: "https", hostname: "pbs.twimg.com" },
      { protocol: "https", hostname: "baces.co.uk" },
      { protocol: "https", hostname: "endpoint-dev.starstech.sa" },
      { protocol: "https", hostname: "upload.wikimedia.org" },
      { protocol: "https", hostname: "blog.ajsrp.com" },
      { protocol: "https", hostname: "artic.arabpage.net" },
      { protocol: "https", hostname: "api-staging.qawafels.com" },
    ],
  },
};

const withNextIntl = createNextIntlPlugin();

module.exports = withNextIntl(nextConfig);
