export const endpoints = {
  auth: {
    phonelogin: "/user/auth/login",
    otp: "/user/auth/check-code",
    refresh: "/user/auth/refresh",
    logout: "/user/auth/logout",
    completeProfile: "/user/dashboard/profile",
  },
  profile: {},
  banners: { index: "/user/home-page/banner" },

  services: {
    medical: "/user/medical-services",
    trasnport: "/user/transport-services",
    products: "/user/products",
  },
  home: {
    partners: "/user/home-page/partner",
  },
  uploadImage: {
    index: "/user/media/upload",
    remove: "/user/media/remove",
  },
  mazad: {
    offer: "/user/dashboard/offers",
    auction: "/user/dashboard/auctions",
    // base path for group auctions; final URL uses `${annualAuctionSingle}/${group_auction_id}/single-auctions`
    annualAuctionSingle: "/user/dashboard/group-auctions",
  },
  general: {
    cameloffers: "/user/offers",
  },
  faq: {
    categories: "/user/faq-categories",
    index: "/user/faqs",
  },
  legal: {
    terms: "/user/terms-and-conditions",
  },
  notifications: {
    index: "/user/dashboard/notifications",
    markAsRead: "/user/dashboard/notifications/mark-as-read",
    delete: "/user/dashboard/notifications",
  },
  publicReviews: "/user/public-reviews",
};
