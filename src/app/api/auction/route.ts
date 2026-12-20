import { NextRequest, NextResponse } from "next/server";
import axios from "axios";
import { API_BASE_URL } from "@/lib/axios";

const API_URL = API_BASE_URL;

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const page = searchParams.get("page") || "1";
  const per_page = searchParams.get("per_page") || "12";
  const status = searchParams.get("status") || undefined;

  try {
    const cookie = req.cookies.get("session")?.value;

    const { data } = await axios.get(`${API_URL}/user/dashboard/auctions`, {
      params: { page, per_page, status },
      headers: {
        Authorization: `Bearer ${cookie}`,
        Accept: "application/json",
      },
      withCredentials: true,
    });

    return NextResponse.json({
      data: data.data?.data || [],
      meta: data.data?.meta || {},
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Failed to fetch auctions" },
      { status: 500 }
    );
  }
}
