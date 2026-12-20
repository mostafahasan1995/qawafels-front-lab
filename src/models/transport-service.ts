export interface TransportService {
  id: string;
  company_name: string;
  description?: string | null;
  category: "camel";
  transport_type: "internal" | "external" | "internal_external";
  phone_number: string;
  whatsapp_number: string;
  /** Aggregate rating (string from API). */
  rating?: string | null;
  media_files?: {
    image?: { url?: string; full_url?: string; original_url?: string };
    logo?: { url?: string; full_url?: string; original_url?: string };
  };
}

export interface TransportPaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface TransportServicesResponse {
  success: boolean;
  message: string;
  data: TransportService[];
  meta: TransportPaginationMeta;
}
