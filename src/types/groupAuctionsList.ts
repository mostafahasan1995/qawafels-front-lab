/** Shared list/pagination shape for GET /user/group-auctions (client + server). */
export interface GroupAuctionsPagination {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  has_more: boolean;
  next_cursor: string | null;
}
