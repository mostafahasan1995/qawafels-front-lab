"use client";

import { atom } from "jotai";

/**
 * Open when an API call returns 403 + `profile_complete: false`
 * (backend middleware on /user/dashboard/* for users without an ID number).
 */
export const profileIncompleteModalOpenAtom = atom(false);
