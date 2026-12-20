import { useInfiniteQuery } from "@tanstack/react-query";
import axios, { AxiosError } from "axios";
import { useLocale } from "next-intl";
import { useSession } from "@/auth/session-provider";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PaymentMethod, WalletBalances } from "@/actions/payment";
import { fetchGeneralSettings } from "@/lib/api";
import { API_BASE_URL } from "@/lib/axios";

const API_URL = API_BASE_URL;

export type GeneralSettingsPayload = Record<string, any>;

export const DEFAULT_GENERAL_SETTINGS: GeneralSettingsPayload = {
  site_name: "قوافل",
  site_description: "المنصة الرئيسية للمزادات والعروض",
  main_logo: "/logo.png",
  colored_logo: "/logo.png",
  white_logo: "/logo.png",
  inverted_logo: "/logo.png",

  platform_1_name: "منصة الابل",
  platform_1_image: "/images/banner.avif",
  platform_1_sponsor_name: "برعاية قوافل الصحراء",
  platform_1_sponsor_image: "/images/qawafel.png",

  platform_2_name: "منصة الإبل",
  platform_2_image: "/images/qawafel.png",
  platform_2_sponsor_name: "برعاية قوافل الصحراء",
  platform_2_sponsor_image: "/images/qawafel.png",

  ios_app_url: "#",
  android_app_url: "#",

  statistic_1_number: "19000",
  statistic_1_text: "عدد عمليات البيع",
  statistic_2_number: "5000",
  statistic_2_text: "عدد المشترين المسجلين",
  statistic_3_number: "13000",
  statistic_3_text: "عدد الإبل المعروضة",
};

export const useGeneralSettings = () => {
  const lang = useLocale();

  return useQuery<GeneralSettingsPayload, AxiosError>({
    queryKey: ["general-settings"],
    queryFn: async () => {
      try {
        const res = await fetchGeneralSettings(lang);
        return (res || {}) as GeneralSettingsPayload;
      } catch (err) {
        // Silently serving defaults makes "my logo/settings didn't change"
        // impossible to tell apart from an unreachable API. Say so in dev.
        if (process.env.NODE_ENV === "development") {
          console.warn(
            "[general-settings] request failed, using bundled defaults:",
            err,
          );
        }
        return {
          ...DEFAULT_GENERAL_SETTINGS,
          _isFallback: true,
        } as GeneralSettingsPayload;
      }
    },
    initialData: {
      ...DEFAULT_GENERAL_SETTINGS,
      _isFallback: true,
    } as GeneralSettingsPayload,
    // Without this, React Query timestamps `initialData` as fresh right now and
    // `staleTime` below suppresses the first fetch for a whole minute, so the
    // page renders the bundled fallbacks and never asks the API. Backdating it
    // marks the defaults stale immediately: they still paint instantly (no
    // flash of an empty header), and the real settings are fetched on mount.
    initialDataUpdatedAt: 0,
    // Keep settings fresh: dashboard edits should appear quickly on the site.
    staleTime: 1000 * 60,
    refetchOnWindowFocus: true,
    retry: 1,
  });
};

export interface Listing {
  id: string;
  title: string;
  description: string;
  animal_type: string;
  /** API may send a number or a formatted string (commas, Arabic digits). */
  price?: string | number | null;
  total_price?: string | number | null;
  status: string;
  main_image?: { url: string };
}

export interface RefundMethodPayload {
  method: "stcp" | "bank_transfer" | string;
  details: Record<string, any>;
}

export interface RefundMethod {
  id: string;
  method: "stcp" | "bank_transfer" | string;
  details: Record<string, any>;
}

export interface WalletTransaction {
  unique_id: string;
  source_type: string;
  source_id: string;
  transaction_date: string;
  balance_type:
  | "available_balance"
  | "pending_balance"
  | "amount_due"
  | "company_commission"
  | string;
  amount: string;
  operation_type: boolean;
  payment_method: "wallet" | "bank_transfer" | "electronic" | "system" | string;
  detail: string;
}

export interface UserPaddleAuctionImage {
  id: number | string | null;
  url: string;
}

export interface UserPaddleAuction {
  id: string;
  type: string;
  auction_unique_id: string;
  title: string;
  description: string;
  auction_state: string;
  image: UserPaddleAuctionImage;
  participation_count: string;
}

export interface UserPaddle {
  id: string;
  unique_id: string;
  paddle_number?: string;
  auction: UserPaddleAuction | null;
  user_id: string;
  price_paddle: string;
  active: boolean | string;
  created_by: string;
  created_at: string | null;
  type?: "normal" | "premium" | "vip";
  status?: "active" | "consumed" | "expired";
  remaining_uses?: number | null;
  reserved_uses?: number | null;
  expires_at?: string | null;
  allowed_auction_type?: "camel" | null;
  is_available?: boolean;
  can_use_for_auction?: boolean;
}

export interface PremiumPlan {
  id: string;
  name: string;
  price: string;
  usage_limit: number;
  validity_days: number;
  active: boolean;
  created_at: string | null;
  updated_at: string | null;
}

interface WalletTransactionsPayload {
  data: WalletTransaction[];
  links: {
    first: string | null;
    last: string | null;
    prev: string | null;
    next: string | null;
  };
  meta: {
    path: string;
    per_page: number;
    next_cursor: string | null;
    prev_cursor: string | null;
  };
}

export const usePaymentMethods = (payment_purpose: string) => {
  const lang = useLocale();
  const session = useSession();
  const token = session?.access_token;

  return useQuery<PaymentMethod[], AxiosError>({
    queryKey: ["payment-methods", payment_purpose],
    enabled: !!payment_purpose && !!token,
    queryFn: async () => {
      const res = await axios.get(
        `${API_URL}/user/dashboard/payment-purposes`,
        {
          headers: {
            Authorization: token ? `Bearer ${token}` : "",
            Accept: "application/json",
            lang,
          },
          params: { payment_purpose },
        },
      );
      return res.data.data as PaymentMethod[];
    },
  });
};

interface UserPaddlesPayload {
  data: UserPaddle[];
  links: {
    first: string | null;
    last: string | null;
    prev: string | null;
    next: string | null;
  };
  meta: {
    path: string;
    per_page: number;
    next_cursor: string | null;
    prev_cursor: string | null;
  };
}

export const useRefundMethod = () => {
  const lang = useLocale();
  const session = useSession();

  return useQuery<RefundMethod | null, AxiosError>({
    queryKey: ["refund-method"],
    queryFn: async () => {
      const token = session?.access_token;
      const res = await axios.get(`${API_URL}/user/dashboard/refund-methods`, {
        headers: {
          Authorization: token ? `Bearer ${token}` : "",
          Accept: "application/json",
          lang,
        },
      });

      return (res.data?.data ?? null) as RefundMethod | null;
    },
  });
};

export const useUpdateRefundMethods = () => {
  const lang = useLocale();
  const session = useSession();

  return useMutation({
    mutationFn: async (payload: RefundMethodPayload) => {
      const token = session?.access_token;
      const res = await axios.put(
        `${API_URL}/user/dashboard/refund-methods`,
        payload,
        {
          headers: {
            Authorization: token ? `Bearer ${token}` : "",
            Accept: "application/json",
            lang,
            "Content-Type": "application/json",
          },
        },
      );

      return res.data;
    },
  });
};

export const useWalletBalances = () => {
  const lang = useLocale();
  const session = useSession();
  const token = session?.access_token;

  return useQuery<WalletBalances, AxiosError>({
    queryKey: ["wallet-balances"],
    enabled: !!token,
    queryFn: async () => {
      const res = await axios.get(`${API_URL}/user/dashboard/wallet/balances`, {
        headers: {
          Authorization: token ? `Bearer ${token}` : "",
          Accept: "application/json",
          lang,
        },
      });
      return res.data.data as WalletBalances;
    },
  });
};

export const useWalletTransactions = (filters: {
  balance_type?: string;
  payment_method?: string;
  operation_type?: boolean;
  from_date?: string;
  to_date?: string;
  per_page?: number;
  cursor?: string | null;
}) => {
  const lang = useLocale();
  const session = useSession();

  return useQuery<WalletTransactionsPayload, AxiosError>({
    queryKey: ["wallet-transactions", filters],
    queryFn: async () => {
      const token = session?.access_token;
      const res = await axios.get(
        `${API_URL}/user/dashboard/wallet/transactions`,
        {
          headers: {
            Authorization: token ? `Bearer ${token}` : "",
            Accept: "application/json",
            lang,
          },
          params: {
            per_page: filters.per_page ?? 15,
            balance_type: filters.balance_type,
            payment_method: filters.payment_method,
            operation_type:
              typeof filters.operation_type === "boolean"
                ? Number(filters.operation_type)
                : undefined,
            from_date: filters.from_date,
            to_date: filters.to_date,
            cursor: filters.cursor || undefined,
          },
        },
      );

      return res.data.data as WalletTransactionsPayload;
    },
  });
};

export interface FinancialTransaction {
  id: string;
  unique_id: string;
  status: string;
  direction: string;
  payment_method: string;
  payment_method_details: any;
  amount: string;
  transaction_date: string;
  created_by: string;
  created_at: string;
  detail: string;
  payable_id: string;
  payable_type: string;
}

interface FinancialTransactionsPayload {
  data: FinancialTransaction[];
  links: {
    first: string | null;
    last: string | null;
    prev: string | null;
    next: string | null;
  };
  meta: {
    path: string;
    per_page: number;
    next_cursor: string | null;
    prev_cursor: string | null;
  };
}

export const useFinancialTransactions = (filters?: {
  per_page?: number;
  cursor?: string | null;
  search?: string;
  status?: string;
  payment_method?: string;
  created_by?: string;
  date_filter_type?: string;
  from_date?: string;
  to_date?: string;
  direction?: string;
}) => {
  const lang = useLocale();
  const session = useSession();

  return useQuery<FinancialTransactionsPayload, AxiosError>({
    queryKey: ["financial-transactions", filters],
    queryFn: async () => {
      const token = session?.access_token;
      const res = await axios.get(
        `${API_URL}/user/dashboard/financial-transactions`,
        {
          headers: {
            Authorization: token ? `Bearer ${token}` : "",
            Accept: "application/json",
            lang,
          },
          params: {
            per_page: filters?.per_page ?? 100,
            cursor: filters?.cursor ?? undefined,
            search: filters?.search || undefined,
            status: filters?.status || undefined,
            payment_method: filters?.payment_method || undefined,
            created_by: filters?.created_by || undefined,
            date_filter_type: filters?.date_filter_type || undefined,
            from_date: filters?.from_date || undefined,
            to_date: filters?.to_date || undefined,
            direction: filters?.direction || undefined,
          },
        },
      );

      return res.data.data as FinancialTransactionsPayload;
    },
  });
};

export const useUserPaddles = (params?: {
  per_page?: number;
  cursor?: string | null;
}) => {
  const lang = useLocale();
  const session = useSession();
  const token = session?.access_token;

  return useQuery<UserPaddlesPayload, AxiosError>({
    queryKey: ["user-paddles", params],
    enabled: !!token,
    queryFn: async () => {
      const res = await axios.get(`${API_URL}/user/dashboard/user-paddles`, {
        headers: {
          Authorization: token ? `Bearer ${token}` : "",
          Accept: "application/json",
          lang,
        },
        params: {
          per_page: params?.per_page ?? 20,
          cursor: params?.cursor ?? undefined,
        },
      });

      return res.data.data as UserPaddlesPayload;
    },
  });
};

export const useAvailablePaddlesForAuction = (
  auctionId?: string,
  auctionType?: "normal" | "annual",
) => {
  const lang = useLocale();
  const session = useSession();
  const token = session?.access_token;
  const authenticated = !!token;

  return useQuery<UserPaddle[], AxiosError>({
    queryKey: ["available-paddles", auctionId, auctionType],
    enabled: !!auctionId && authenticated,
    staleTime: 0,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      if (!auctionId) throw new Error("Auction ID is required");
      const res = await axios.get(
        `${API_URL}/user/dashboard/paddle-subscriptions/available-for-auction/${auctionId}`,
        {
          headers: {
            Authorization: token ? `Bearer ${token}` : "",
            Accept: "application/json",
            lang,
          },
          params: {
            auction_type: auctionType,
          },
        },
      );
      return res.data.data as UserPaddle[];
    },
  });
};

/** Localized `auction_terms` from GET /user/group-auctions/{id} (not from paddle endpoints). */
export const useGroupAuctionLocalizedAuctionTerms = (
  groupAuctionId: string | null | undefined,
  options: {
    modalOpen: boolean;
    /** When string | null, skips fetch (SSR or parent already merged show payload). */
    prefetchedTerms?: string | null | undefined;
  },
) => {
  const lang = useLocale();
  const session = useSession();
  const token = session?.access_token;
  const prefetched = options.prefetchedTerms;

  return useQuery<string | null, AxiosError>({
    queryKey: ["group-auction-localized-auction-terms", groupAuctionId, lang],
    enabled:
      Boolean(
        options.modalOpen &&
          groupAuctionId &&
          prefetched === undefined &&
          token,
      ),
    staleTime: 1000 * 60 * 5,
    queryFn: async () => {
      if (!groupAuctionId) return null;
      const res = await axios.get(`${API_URL}/user/group-auctions/${groupAuctionId}`, {
        headers: {
          Authorization: token ? `Bearer ${token}` : "",
          Accept: "application/json",
          lang,
          "Accept-Language": lang,
        },
      });
      const raw = (res.data as { data?: { auction_terms?: string | null } })?.data
        ?.auction_terms;
      if (raw == null || String(raw).trim() === "") return null;
      return String(raw);
    },
  });
};

export const usePremiumPlan = () => {
  const lang = useLocale();
  const session = useSession();
  const token = session?.access_token;
  const authenticated = !!token;

  return useQuery<PremiumPlan | null, AxiosError>({
    queryKey: ["premium-plan"],
    enabled: authenticated,
    queryFn: async () => {
      const res = await axios.get(
        `${API_URL}/user/dashboard/paddle-subscriptions/premium-plan`,
        {
          headers: {
            Authorization: token ? `Bearer ${token}` : "",
            Accept: "application/json",
            lang,
          },
        },
      );
      return (res.data?.data ?? null) as PremiumPlan | null;
    },
  });
};

export const usePurchasePremiumPaddle = () => {
  const lang = useLocale();
  const session = useSession();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const token = session?.access_token;
      const res = await axios.post(
        `${API_URL}/user/dashboard/paddle-subscriptions/purchase-premium`,
        {},
        {
          headers: {
            Authorization: token ? `Bearer ${token}` : "",
            Accept: "application/json",
            lang,
            "Content-Type": "application/json",
          },
        },
      );
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user-paddles"] });
      queryClient.invalidateQueries({ queryKey: ["wallet-balances"] });
    },
  });
};

export const usePurchasePremiumPaddleForGroupAuction = (
  groupAuctionId?: string,
) => {
  const lang = useLocale();
  const session = useSession();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (options?: { hideName?: boolean }) => {
      if (!groupAuctionId) {
        throw new Error("Group auction ID is required");
      }
      const token = session?.access_token;
      const res = await axios.post(
        `${API_URL}/user/dashboard/paddle-subscriptions/purchase-premium`,
        {
          group_auction_id: groupAuctionId,
          ...(options?.hideName ? { hide_name: true } : {}),
        },
        {
          headers: {
            Authorization: token ? `Bearer ${token}` : "",
            Accept: "application/json",
            lang,
            "Content-Type": "application/json",
          },
        },
      );
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user-paddles"] });
      queryClient.invalidateQueries({ queryKey: ["wallet-balances"] });
      if (groupAuctionId) {
        queryClient.invalidateQueries({
          queryKey: ["available-paddles", groupAuctionId, "annual"],
        });
      }
    },
  });
};

export const useLiveListings = (filters?: {
  status?: string;
  animal_type?: string;
}) => {
  const lang = useLocale();
  const session = useSession();

  return useInfiniteQuery<
    { data: Listing[]; nextPage: number | null },
    AxiosError
  >({
    queryKey: ["live_listings", filters],
    initialPageParam: 1,
    queryFn: async ({ pageParam = 1 }) => {
      const per_page = 12;
      const token = session?.access_token;

      const res = await axios.get(`${API_URL}/user/dashboard/offers`, {
        headers: {
          Authorization: token ? `Bearer ${token}` : "",
          Accept: "application/json",
          lang,
        },
        params: {
          per_page,
          page: pageParam,
          status: filters?.status || undefined,
          animal_type: filters?.animal_type || undefined,
        },
      });

      const { data, links } = res.data.data;
      const nextPage = links?.next ? Number(pageParam) + 1 : null;

      return { data, nextPage };
    },
    getNextPageParam: (lastPage) => lastPage.nextPage,
  });
};

export const useDeleteListing = () => {
  const lang = useLocale();
  const session = useSession();
  const queryClient = useQueryClient();

  return useMutation<{ success?: boolean }, AxiosError, { id: string }>({
    mutationFn: async ({ id }) => {
      const token = session?.access_token;
      const res = await axios.delete(
        `${API_URL}/user/dashboard/offers/${encodeURIComponent(id)}`,
        {
          headers: {
            Authorization: token ? `Bearer ${token}` : "",
            Accept: "application/json",
            lang,
          },
        },
      );

      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["live_listings"] });
    },
  });
};

export const useDeleteAuction = () => {
  const lang = useLocale();
  const session = useSession();
  const queryClient = useQueryClient();

  return useMutation<{ success?: boolean }, AxiosError, { id: string }>({
    mutationFn: async ({ id }) => {
      const token = session?.access_token;
      const res = await axios.delete(
        `${API_URL}/user/dashboard/auctions/${encodeURIComponent(id)}`,
        {
          headers: {
            Authorization: token ? `Bearer ${token}` : "",
            Accept: "application/json",
            lang,
          },
        },
      );

      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["auctions-personal"] });
    },
  });
};

export const useAnnualGroupAuctions = () => {
  const lang = useLocale();
  const session = useSession();

  return useInfiniteQuery<{ data: any[]; nextPage: number | null }, AxiosError>(
    {
      queryKey: ["annual-group-auctions"],
      initialPageParam: 1,
      queryFn: async (ctx: any) => {
        const pageParam: number = ctx?.pageParam ?? 1;
        const per_page = 20;
        const token = session?.access_token;

        const res = await axios.get(
          `${API_URL}/user/dashboard/group-auctions`,
          {
            headers: {
              Authorization: token ? `Bearer ${token}` : "",
              Accept: "application/json",
              lang,
            },
            params: { page: pageParam, per_page },
          },
        );

        const payload = (res.data?.data ?? {}) as any;
        const items: any[] = payload.data ?? [];
        const hasNext = Boolean(
          payload?.links?.next || payload?.meta?.next_cursor,
        );

        return { data: items, nextPage: hasNext ? pageParam + 1 : null };
      },
      getNextPageParam: (lastPage) => lastPage.nextPage,
    },
  );
};

export const useMyYearlyAuctionGroups = () => {
  const lang = useLocale();
  const session = useSession();

  return useInfiniteQuery<{ data: any[]; nextPage: number | null }, AxiosError>(
    {
      queryKey: ["my-yearly-auction-groups"],
      initialPageParam: 1,
      queryFn: async (ctx: any) => {
        const pageParam: number = ctx?.pageParam ?? 1;
        const per_page = 20;
        const token = session?.access_token;

        const res = await axios.get(
          `${API_URL}/user/dashboard/yearly-auctions/my-auction-groups`,
          {
            headers: {
              Authorization: token ? `Bearer ${token}` : "",
              Accept: "application/json",
              lang,
            },
            params: { page: pageParam, per_page },
          },
        );

        // Handle both { data: { data: [] } } and { data: [] } formats
        let items: any[] = [];
        if (Array.isArray(res.data?.data)) {
          items = res.data.data;
        } else if (res.data?.data?.data && Array.isArray(res.data.data.data)) {
          items = res.data.data.data;
        } else if (res.data?.data && Array.isArray(res.data.data)) {
          items = res.data.data;
        }

        const payload = res.data?.data ?? {};
        const hasNext = Boolean(
          payload?.links?.next ||
          payload?.meta?.next_cursor ||
          (Array.isArray(payload) && items.length === per_page)
        );

        return { data: items, nextPage: hasNext ? pageParam + 1 : null };
      },
      getNextPageParam: (lastPage) => lastPage.nextPage,
    },
  );
};

export type MyPurchasesQueryParams = {
  /** @default 100 (API max 100) */
  perPage?: number;
  type?: "auction" | "offer";
  dateFrom?: string;
  dateTo?: string;
  /** @default true */
  enabled?: boolean;
};

export const useMyPurchases = (params: MyPurchasesQueryParams = {}) => {
  const lang = useLocale();
  const session = useSession();
  const perPage = Math.min(
    100,
    Math.max(1, Number(params.perPage) || 100),
  );
  const type = params.type;
  const dateFrom = params.dateFrom?.trim() || undefined;
  const dateTo = params.dateTo?.trim() || undefined;

  return useInfiniteQuery<{ data: any[]; nextPage: number | null }, AxiosError>(
    {
      queryKey: ["my-purchases", perPage, type ?? "", dateFrom ?? "", dateTo ?? ""],
      enabled: params.enabled ?? true,
      initialPageParam: 1,
      queryFn: async (ctx: any) => {
        const pageParam: number = ctx?.pageParam ?? 1;
        const token = session?.access_token;

        const queryParams: Record<string, string | number> = {
          page: pageParam,
          per_page: perPage,
        };
        if (type) queryParams.type = type;
        if (dateFrom) queryParams.date_from = dateFrom;
        if (dateTo) queryParams.date_to = dateTo;

        const res = await axios.get(
          `${API_URL}/user/dashboard/market-transaction/my-purchases`,
          {
            headers: {
              Authorization: token ? `Bearer ${token}` : "",
              Accept: "application/json",
              lang,
            },
            params: queryParams,
          },
        );

        const payload = (res.data?.data ?? {}) as any;
        const items: any[] = payload.data ?? [];
        const hasNext = Boolean(
          payload?.links?.next || payload?.meta?.next_cursor,
        );

        return { data: items, nextPage: hasNext ? pageParam + 1 : null };
      },
      getNextPageParam: (lastPage) => lastPage.nextPage,
    },
  );
};

/**
 * How long the buyer has left to pay the remaining amount of a purchase:
 * `id` is the market transaction, `seconds` is 0 when nothing is due.
 */
export const useRemainingPaymentCountdown = () => {
  const lang = useLocale();
  const session = useSession();
  const token = session?.access_token;

  return useQuery({
    queryKey: ["remaining-payment-countdown"],
    enabled: !!token,
    retry: false,
    refetchInterval: 60_000,
    queryFn: async () => {
      const res = await axios.get(
        `${API_URL}/user/dashboard/market-transaction/remaining-payment-countdown`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
            lang,
          },
        },
      );
      const data = res.data?.data;
      const seconds = Math.floor(Number(data?.remaining_payment_seconds));
      return {
        id: data?.id != null ? String(data.id) : null,
        seconds: Number.isFinite(seconds) && seconds > 0 ? seconds : 0,
      };
    },
  });
};

export interface InstallmentRecord {
  id: number;
  bill_id: number;
  installment_no: number;
  due_date: string | null;
  amount: string | number;
  total_paid_amount: string | number;
  status: string;
  is_down_payment: boolean;
  paid_date: string | null;
  bill?: {
    id: number;
    no?: string | null;
    details?: Array<{
      id: number;
      bill_id: number;
      product_name?: string | null;
    }>;
    client?: {
      id: number;
      name?: string | null;
      phone?: string | null;
      department?: { id: number; name?: string | null } | null;
      city?: { id: number; name?: string | null } | null;
    } | null;
  } | null;
}

export const useInstallments = () => {
  const lang = useLocale();
  const session = useSession();

  return useInfiniteQuery<
    { data: InstallmentRecord[]; nextPage: number | null },
    AxiosError
  >({
    queryKey: ["installments"],
    initialPageParam: 1,
    queryFn: async (ctx: any) => {
      const pageParam: number = ctx?.pageParam ?? 1;
      const per_page = 20;
      const token = session?.access_token;

      const res = await axios.get(`${API_URL}/installments`, {
        headers: {
          Authorization: token ? `Bearer ${token}` : "",
          Accept: "application/json",
          lang,
        },
        params: { page: pageParam, per_page },
      });

      const payload = res.data?.data;
      const items: InstallmentRecord[] = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.data)
          ? payload.data
          : [];

      const paginationMeta = Array.isArray(payload) ? res.data : payload;
      const hasNext = Boolean(
        paginationMeta?.links?.next ||
        paginationMeta?.meta?.next_cursor ||
        (typeof paginationMeta?.meta?.current_page === "number" &&
          typeof paginationMeta?.meta?.last_page === "number" &&
          paginationMeta.meta.current_page < paginationMeta.meta.last_page) ||
        (items.length === per_page &&
          !paginationMeta?.links &&
          !paginationMeta?.meta),
      );

      return { data: items, nextPage: hasNext ? pageParam + 1 : null };
    },
    getNextPageParam: (lastPage) => lastPage.nextPage,
  });
};

/** Query params for `GET /user/dashboard/auctions` (Laravel validation). */
export type DashboardAuctionsFilters = {
  search?: string;
  status?:
  | "accepted"
  | "rejected"
  | "withdrawn"
  | "sold"
  | "unsold"
  | "waiting_for_seller";
  animal_type?: "camel";
  is_group?: boolean;
  allowed_animal?: "camel";
  auction_state?: "upcoming" | "active" | "ended";
  auction_type?: "live" | "electronic";
};

function buildDashboardAuctionsParams(
  page: number,
  per_page: number,
  filters: DashboardAuctionsFilters,
): Record<string, string | number | boolean> {
  const params: Record<string, string | number | boolean> = {
    page,
    per_page,
  };
  const q = filters.search?.trim();
  if (q) params.search = q.slice(0, 255);
  if (filters.status) params.status = filters.status;
  if (filters.animal_type) params.animal_type = filters.animal_type;
  if (typeof filters.is_group === "boolean") params.is_group = filters.is_group;
  if (filters.allowed_animal) params.allowed_animal = filters.allowed_animal;
  if (filters.auction_state) params.auction_state = filters.auction_state;
  if (filters.auction_type) params.auction_type = filters.auction_type;
  return params;
}

export const useAuctions = (filters: DashboardAuctionsFilters = {}) => {
  const lang = useLocale();
  const session = useSession();

  return useInfiniteQuery<
    { data: Listing[]; nextPage: number | null },
    AxiosError
  >({
    queryKey: ["auctions-personal", filters] as const,
    initialPageParam: 1,
    queryFn: async ({ pageParam = 1 }) => {
      const per_page = 12;
      const token = session?.access_token;
      const page = typeof pageParam === "number" ? pageParam : 1;

      const res = await axios.get(`${API_URL}/user/dashboard/auctions`, {
        params: buildDashboardAuctionsParams(page, per_page, filters),
        headers: {
          Authorization: token ? `Bearer ${token}` : "",
          Accept: "application/json",
          lang,
        },
      });

      const payload = res.data?.data;
      const data: Listing[] = Array.isArray(payload?.data)
        ? payload.data
        : Array.isArray(payload)
          ? payload
          : [];
      const links = payload?.links;
      const meta = payload?.meta;
      const hasNext = Boolean(
        links?.next ||
        (typeof meta?.current_page === "number" &&
          typeof meta?.last_page === "number" &&
          meta.current_page < meta.last_page),
      );
      const nextPage = hasNext ? page + 1 : null;
      return { data, nextPage };
    },
    getNextPageParam: (lastPage) => lastPage.nextPage,
  });
};

export const useAuction = (id?: string) => {
  const lang = useLocale();
  const session = useSession();

  return useInfiniteQuery<{ data: any }, AxiosError>({
    queryKey: ["auction-details", id],
    initialPageParam: 1,
    enabled: !!id, // ما يشتغل إلا لما يكون فيه id
    queryFn: async () => {
      const token = session?.access_token;
      if (!id) throw new Error("Auction ID is required");

      const res = await axios.get(`${API_URL}/user/auctions/${id}`, {
        headers: {
          Authorization: token ? `Bearer ${token}` : "",
          Accept: "application/json",
          lang,
        },
      });

      return { data: res.data.data };
    },
    getNextPageParam: () => null,
  });
};

export const useOffer = (id?: string) => {
  const lang = useLocale();
  const session = useSession();

  return useInfiniteQuery<{ data: any }, AxiosError>({
    queryKey: ["offer-details", id],
    initialPageParam: 1,
    enabled: !!id,
    queryFn: async () => {
      const token = session?.access_token;
      if (!id) throw new Error("Offer ID is required");

      const res = await axios.get(`${API_URL}/user/dashboard/offers/${id}`, {
        headers: {
          Authorization: token ? `Bearer ${token}` : "",
          Accept: "application/json",
          lang,
        },
      });

      return { data: res.data.data };
    },
    getNextPageParam: () => null,
  });
};

export const useProfile = (options?: {
  enabled?: boolean;
  retry?: boolean | number;
}) => {
  const lang = useLocale();
  const session = useSession();

  return useQuery({
    queryKey: ["user-profile"],
    enabled: options?.enabled ?? true,
    ...(options?.retry !== undefined ? { retry: options.retry } : {}),
    queryFn: async () => {
      const token = session?.access_token;
      const res = await axios.get(`${API_URL}/user/dashboard/profile`, {
        headers: {
          Authorization: token ? `Bearer ${token}` : "",
          Accept: "application/json",
          lang,
        },
      });
      const body = res.data;
      return body?.data ?? body;
    },
  });
};

export const useUpdateProfile = () => {
  const lang = useLocale();
  const session = useSession();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (formData: any) => {
      const token = session?.access_token;
      const res = await axios.post(
        `${API_URL}/user/dashboard/profile`,
        formData,
        {
          headers: {
            Authorization: token ? `Bearer ${token}` : "",
            Accept: "application/json",
            lang,
          },
        },
      );
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user-profile"] });
    },
  });
};

// Favorites hooks
export const useFavorites = (type: "offer" | "auction" = "offer") => {
  const lang = useLocale();
  const session = useSession();

  return useInfiniteQuery<
    { data: Listing[]; nextPage: number | null },
    AxiosError
  >({
    queryKey: ["favorites", type],
    initialPageParam: 1,
    queryFn: async (ctx: any) => {
      const pageParam: number = ctx?.pageParam ?? 1;
      const per_page = 12;
      const token = session?.access_token;

      const res = await axios.get(`${API_URL}/user/dashboard/favorites`, {
        headers: {
          Authorization: token ? `Bearer ${token}` : "",
          Accept: "application/json",
          lang,
        },
        params: { type, page: pageParam, per_page },
      });

      const payload = (res.data?.data ?? {}) as any;
      const items: Listing[] = payload.data ?? [];
      const hasNext = Boolean(
        payload?.links?.next || payload?.meta?.next_cursor,
      );

      return { data: items, nextPage: hasNext ? pageParam + 1 : null };
    },
    getNextPageParam: (lastPage) => lastPage.nextPage,
  });
};

export type MySalesQueryParams = {
  /** @default 100 (API max typically 100) */
  perPage?: number;
  type?: "auction" | "offer";
  dateFrom?: string;
  dateTo?: string;
};

export const useMySales = (params: MySalesQueryParams = {}) => {
  const lang = useLocale();
  const session = useSession();
  const perPage = Math.min(
    100,
    Math.max(1, Number(params.perPage) || 100),
  );
  const type = params.type;
  const dateFrom = params.dateFrom?.trim() || undefined;
  const dateTo = params.dateTo?.trim() || undefined;

  return useInfiniteQuery<{ data: any[]; nextPage: number | null }, AxiosError>(
    {
      queryKey: ["my-sales", perPage, type ?? "", dateFrom ?? "", dateTo ?? ""],
      initialPageParam: 1,
      queryFn: async (ctx: any) => {
        const pageParam: number = ctx?.pageParam ?? 1;
        const token = session?.access_token;

        const queryParams: Record<string, string | number> = {
          page: pageParam,
          per_page: perPage,
        };
        if (type) queryParams.type = type;
        if (dateFrom) queryParams.date_from = dateFrom;
        if (dateTo) queryParams.date_to = dateTo;

        const res = await axios.get(
          `${API_URL}/user/dashboard/market-transaction/my-sales`,
          {
            headers: {
              Authorization: token ? `Bearer ${token}` : "",
              Accept: "application/json",
              lang,
            },
            params: queryParams,
          },
        );

        const payload = (res.data?.data ?? {}) as any;
        const items: any[] = payload.data ?? [];
        const hasNext = Boolean(
          payload?.links?.next || payload?.meta?.next_cursor,
        );

        return { data: items, nextPage: hasNext ? pageParam + 1 : null };
      },
      getNextPageParam: (lastPage) => lastPage.nextPage,
    },
  );
};

export const useToggleFavorite = () => {
  const lang = useLocale();
  const session = useSession();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      type,
    }: {
      id: string;
      type: "offer" | "auction";
    }) => {
      const token = session?.access_token;
      const form = new FormData();
      form.append("favoritable_id", id);
      form.append("type", type);

      const res = await axios.post(
        `${API_URL}/user/dashboard/favorites/toggle`,
        form,
        {
          headers: {
            Authorization: token ? `Bearer ${token}` : "",
            Accept: "application/json",
            lang,
          },
        },
      );
      return res.data;
    },
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ["favorites", vars.type] });
    },
  });
};
