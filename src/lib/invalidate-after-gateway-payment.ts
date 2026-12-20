import type { QueryClient } from "@tanstack/react-query";

/**
 * Broad refetch after Telr webhook marks gateway payment complete (or soft refresh on poll timeout).
 * Feature pages may also pass usePaymentSuccess({ onSuccess }) for targeted updates.
 */
export function invalidateAfterGatewayPaymentSettled(
  queryClient: QueryClient,
): void {
  const keys: readonly (readonly string[])[] = [
    ["wallet-balances"],
    ["wallet-transactions"],
    ["financial-transactions"],
    ["user-paddles"],
    ["available-paddles"],
    ["my-purchases"],
    ["remaining-payment-countdown"],
    ["my-sales"],
    ["installments"],
    ["auctions-personal"],
    ["annual-group-auctions"],
    ["my-yearly-auction-groups"],
    ["auction-details"],
    ["live_listings"],
    ["payment-methods"],
    ["user-profile"],
  ] as const;

  for (const queryKey of keys) {
    void queryClient.invalidateQueries({ queryKey: [...queryKey] });
  }
}
