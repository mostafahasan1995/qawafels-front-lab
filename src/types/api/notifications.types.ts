export interface Notification {
  id: string;
  title: string;
  body: string;
  read_at: string | null;
  created_at: string;
}

export interface NotificationsResponse {
  success: boolean;
  message: string;
  data: {
    data: Notification[];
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
  };
}

export interface MarkAsReadRequest {
  notification_ids: string[];
}

export interface DeleteNotificationsRequest {
  notification_ids: string[];
}
