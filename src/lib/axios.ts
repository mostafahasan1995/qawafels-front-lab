import axios from "axios";

/**
 * Resolved API base URL.  Falls back to the production endpoint so that
 * client-side code never sends requests to `/undefined/…` when the env
 * var was missing at build time.
 */
export const API_BASE_URL: string =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_BASE_URL) ||
  "https://api-staging.qawafels.com/api";

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
  withCredentials: true,
});
