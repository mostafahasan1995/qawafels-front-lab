import { useMemo } from "react";
import { useCookie } from "react-use";
import { LoginContext } from "@/(pages)/login/login-context";

export default function useLastSession() {
  const [lastSessionCookie] = useCookie("last-session");
  const parsedLastSession = useMemo(() => {
    if (!lastSessionCookie) return undefined;
    try {
      return JSON.parse(lastSessionCookie) as LoginContext["lastSession"];
    } catch {
      return undefined;
    }
  }, [lastSessionCookie]);
  return parsedLastSession;
}
