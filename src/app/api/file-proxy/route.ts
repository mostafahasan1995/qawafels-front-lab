import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const ALLOWED_HOSTS = ["api-staging.qawafels.com", "dev-endpoint.ataya.sa"];

function safeFilename(value: string) {
  return value.replace(/[^a-zA-Z0-9._-]/g, "_");
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const rawUrl = searchParams.get("url");

  if (!rawUrl) {
    return new NextResponse("Missing url", {
      status: 400,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  let target: URL;
  try {
    target = new URL(rawUrl);
  } catch {
    return new NextResponse("Invalid url", {
      status: 400,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  if (target.protocol !== "https:") {
    return new NextResponse("Only https is allowed", {
      status: 403,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  if (!ALLOWED_HOSTS.includes(target.hostname)) {
    return new NextResponse("Host not allowed", {
      status: 403,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  const range = req.headers.get("range") || undefined;
  const authorization = req.headers.get("authorization") || undefined;
  const cookie = req.headers.get("cookie") || undefined;

  const upstream = await fetch(target.toString(), {
    method: "GET",
    headers: {
      Accept: "application/pdf,*/*",
      ...(range ? { Range: range } : {}),
      "Accept-Encoding": "identity",
      ...(authorization ? { Authorization: authorization } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
    },
    redirect: "follow",
  });

  if (!upstream.ok) {
    let text = "Upstream request failed";
    try {
      const ct = upstream.headers.get("content-type") || "";
      if (ct.includes("application/json")) {
        const j: any = await upstream.json();
        if (j?.message) text = String(j.message);
        else if (j?.error) text = String(j.error);
      } else {
        const t = await upstream.text();
        if (t) text = t.slice(0, 1000);
      }
    } catch {
      // ignore parse errors
    }

    return new NextResponse(text, {
      status: upstream.status,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  const isPdfByUrl = target.pathname.toLowerCase().endsWith(".pdf");
  const upstreamContentType = upstream.headers.get("content-type") || "";
  const contentType = isPdfByUrl
    ? "application/pdf"
    : upstreamContentType || "application/octet-stream";
  const filenameParam = searchParams.get("filename");
  const fallbackName =
    target.pathname.split("/").filter(Boolean).pop() || "file";
  const desired = filenameParam || fallbackName;
  const ensuredPdfName =
    isPdfByUrl && !desired.toLowerCase().endsWith(".pdf")
      ? `${desired}.pdf`
      : desired;
  const filename = safeFilename(ensuredPdfName);

  const headers = new Headers();
  headers.set("Content-Type", contentType);
  headers.set("Content-Disposition", `inline; filename=\"${filename}\"`);
  headers.set("Cache-Control", "private, max-age=0, must-revalidate");

  headers.set("Accept-Ranges", "bytes");

  const contentRange = upstream.headers.get("content-range");
  if (contentRange) headers.set("Content-Range", contentRange);

  const length = upstream.headers.get("content-length");
  if (length) headers.set("Content-Length", length);

  return new NextResponse(upstream.body, {
    status: upstream.status,
    headers,
  });
}
