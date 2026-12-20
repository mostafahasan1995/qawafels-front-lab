/** Only an explicitly complete server profile may bypass onboarding. */
export function requiresProfileCompletion(
  user: { profile_complete?: unknown; phone?: unknown } | null | undefined,
): boolean {
  return (
    user?.profile_complete !== true ||
    typeof user.phone !== "string" ||
    !user.phone.trim()
  );
}
