import { NextRequest } from "next/server";
import { handlers } from "@/auth";

async function withPublicOrigin(req: NextRequest): Promise<NextRequest> {
  const envUrl = process.env.AUTH_URL || process.env.NEXTAUTH_URL;
  const forwardedHost =
    req.headers.get("x-forwarded-host") || req.headers.get("host");
  const forwardedProto = (
    req.headers.get("x-forwarded-proto") || "https"
  ).split(",")[0].trim();

  let targetOrigin: string | null = null;
  if (envUrl) {
    try {
      targetOrigin = new URL(envUrl).origin;
    } catch {
      targetOrigin = null;
    }
  }
  if (!targetOrigin && forwardedHost && !forwardedHost.startsWith("0.0.0.0")) {
    const cleanHost = forwardedHost.split(",")[0].trim();
    targetOrigin = `${forwardedProto}://${cleanHost}`;
  }

  if (!targetOrigin) return req;

  const current = new URL(req.url);
  if (current.origin === targetOrigin) return req;

  const rewrittenUrl = `${targetOrigin}${current.pathname}${current.search}`;
  const isBodyless = req.method === "GET" || req.method === "HEAD";
  const body = isBodyless ? undefined : await req.arrayBuffer();

  return new NextRequest(rewrittenUrl, {
    method: req.method,
    headers: req.headers,
    body,
  });
}

export async function GET(req: NextRequest) {
  return handlers.GET(await withPublicOrigin(req));
}

export async function POST(req: NextRequest) {
  return handlers.POST(await withPublicOrigin(req));
}
