import { NextRequest, NextResponse } from "next/server";
import { api } from "@/lib/axios";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const groupId = searchParams.get("groupId");
  const cursor = searchParams.get("cursor");
  const dayNumber = searchParams.get("day_number");

  if (!groupId) {
    return NextResponse.json(
      { success: false, message: "groupId is required" },
      { status: 400 },
    );
  }

  try {
    const params = new URLSearchParams();
    if (cursor) params.set("cursor", cursor);
    if (dayNumber) params.set("day_number", dayNumber);
    const query = params.toString() ? `?${params.toString()}` : "";
    const response = await api.get(
      `/user/group-auctions/${groupId}/auction-groups${query}`,
    );

    return NextResponse.json(response.data, { status: 200 });
  } catch (error: any) {
    const status = error?.response?.status ?? 500;
    const message =
      error?.response?.data?.message ||
      error?.message ||
      "Failed to fetch auction groups";

    return NextResponse.json({ success: false, message }, { status });
  }
}
