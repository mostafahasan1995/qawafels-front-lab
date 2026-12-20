import { NextRequest, NextResponse } from "next/server";
import { api } from "@/lib/axios";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  if (!id) {
    return NextResponse.json(
      { success: false, message: "id is required" },
      { status: 400 }
    );
  }

  try {
    const response = await api.get(`/user/single-auctions/${id}`);
    return NextResponse.json(response.data, { status: 200 });
  } catch (error: any) {
    const status = error?.response?.status ?? 500;
    const message =
      error?.response?.data?.message ||
      error?.message ||
      "Failed to fetch single auction";

    return NextResponse.json({ success: false, message }, { status });
  }
}
