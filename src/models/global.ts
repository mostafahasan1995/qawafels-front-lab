export interface MutationResponse<T = any> {
  message: string;
  success: boolean;
  data: T;
}
export interface MutationResponseCustom<T = any> {
  success: boolean;
  message: string;
  data: {
    user: T;
    access_token: string;
    token_type: string;
    expires_in: number;
  };
}

export interface BaseAPIResponse<T> {
  success: boolean;
  message: string;
  data: T;
}
export interface GetPaginatedRequest<T>
  extends BaseAPIResponse<{
    [x: string]: any;
    data: T;
    current_page: number;
    last_page: number;
    total: number;
  }> {}
