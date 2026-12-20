import { beforeEach, describe, expect, it, vi } from "vitest";
import { fetcher } from "@/utlis/fetcher";
import { createAuction, submitListing } from "./mutation";

vi.mock("@/utlis/fetcher", () => ({ fetcher: vi.fn() }));
vi.mock("next-intl/server", () => ({
  getTranslations: vi.fn(async () => (key: string) => `translated:${key}`),
}));

describe("customer listing publication policy", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(fetcher).mockResolvedValue({ success: true, data: { id: "listing" } });
  });

  it("rejects individual publication without sending an API mutation", async () => {
    expect(await createAuction({ auction_type: "live" })).toEqual({ success: false, message: "translated:admin_only" });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("also blocks individual publication through the shared submit action", async () => {
    expect((await submitListing({ auction_type: "electronic" }, "auction")).success).toBe(false);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("preserves participation requests for existing group auctions", async () => {
    expect((await submitListing({ group_auction_id: "group" }, "auction")).success).toBe(true);
    expect(fetcher).toHaveBeenCalledWith("/user/dashboard/group-auctions/group/single-auctions", expect.objectContaining({ method: "POST" }));
  });

  it("preserves fixed-price offers", async () => {
    await submitListing({ price: "1000" }, "fixed");
    expect(fetcher).toHaveBeenCalledWith("/user/dashboard/offers", expect.objectContaining({ method: "POST" }));
  });
});
