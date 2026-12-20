export interface IBaseResponse<TData = any> {
  status: boolean;
  code: number;
  data?: TData;
  description?: string;
  message: string;
  currentCity?: {
    id: number;
    name_en: string;
    name_ar: string;
    allow_cash: boolean;
    min_price: string;
    dates: string[];
    delivery_period: {
      id: number;
      name_ar: string;
      name_en: string;
      is_active: boolean;
      integrate_id: number;
      time_hhmm: string;
      from: string;
      to: string;
      created_at: string;
      updated_at: string;
    }[];
  };
}
