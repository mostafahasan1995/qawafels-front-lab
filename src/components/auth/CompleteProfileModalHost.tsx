"use client";

import { useAtom } from "jotai";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import CompleteProfileModal from "@/views/shared/completeModal";
import { useSession, useSessionActions } from "@/auth/session-provider";
import { useProfile } from "@/lib/clientQueries";
import { profileIncompleteModalOpenAtom } from "@/components/state/profileIncompleteAtom";

/**
 * Shown when the backend refuses a /user/dashboard/* request with
 * 403 + profile_complete: false (the user has no ID number yet).
 * Uses the same form as the login flow; once it is saved, every query is
 * refetched so the dashboard loads.
 */
export default function CompleteProfileModalHost() {
  const [open, setOpen] = useAtom(profileIncompleteModalOpenAtom);
  const session = useSession();
  const { setSession } = useSessionActions();
  const queryClient = useQueryClient();
  const router = useRouter();
  const token = session?.access_token ?? null;

  // Prefill with what the user already entered; fall back to the session
  // when the profile cannot be read.
  const profileQuery = useProfile({ enabled: open && !!token, retry: false });

  if (!open || !token) return null;
  // Wait for the prefill so it cannot overwrite what the user types.
  if (profileQuery.isLoading) return null;

  const profile =
    profileQuery.data && typeof profileQuery.data === "object"
      ? profileQuery.data
      : session;

  return (
    <CompleteProfileModal
      isOpen
      token={token}
      user={profile}
      onSaved={() => {
        if (session) setSession({ ...session, profile_complete: true });
        queryClient.invalidateQueries();
        router.refresh();
      }}
      onClose={() => setOpen(false)}
    />
  );
}
