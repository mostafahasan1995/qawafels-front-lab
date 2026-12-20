"use client";

import axios from "axios";
import { api } from "@/lib/axios";
import { attachArchivedAccountInterceptor } from "@/lib/handle-archived-account";

let installed = false;

/** Call once on the client (e.g. from Providers) so all axios traffic is covered. */
export function ensureArchivedAccountAxiosInterceptors(): void {
  if (typeof window === "undefined" || installed) return;
  installed = true;
  attachArchivedAccountInterceptor(axios);
  attachArchivedAccountInterceptor(api);
}
