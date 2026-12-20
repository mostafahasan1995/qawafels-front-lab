"use client";

import { useEffect, useRef } from "react";
import { useAtomValue, useSetAtom } from "jotai";
import { pendingLoginIntentAtom } from "@/components/state/loginAtom";
import { useSession } from "./session-provider";

/**
 * Resumes an action that was interrupted by the login modal.
 *
 * The gated component stores an intent (see pendingLoginIntentAtom) instead of
 * a callback, so this effect runs after the session context has re-rendered the
 * component with a real session — a stored callback would still close over the
 * pre-login `session === null` and immediately re-open the login modal.
 *
 * The intent is consumed exactly once, and only when it belongs to this
 * component.
 */
export function useResumeAfterLogin(
  intent: string,
  resume: () => void,
): void {
  const session = useSession();
  const pendingIntent = useAtomValue(pendingLoginIntentAtom);
  const setPendingIntent = useSetAtom(pendingLoginIntentAtom);
  const resumeRef = useRef(resume);
  resumeRef.current = resume;

  useEffect(() => {
    if (!session) return;
    if (pendingIntent !== intent) return;
    setPendingIntent(null);
    resumeRef.current();
  }, [session, pendingIntent, intent, setPendingIntent]);
}
