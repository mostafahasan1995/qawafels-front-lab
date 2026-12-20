"use client";

import { atom } from "jotai";

/** Open when API returns 403 + is_archived (Laravel CheckArchivedUser). */
export const archivedAccountModalOpenAtom = atom(false);
