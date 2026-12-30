import { STAGE_TOOLS } from "./stage-tools";
import { PANEL } from "./panel";
import { ONLINE_ROOMS } from "./online-rooms";
import { NextRequest } from "next/server";
import { NOVA_HTML } from "./nova-html";
import { COMMAND_CENTER_LAYOUT } from "./command-center";
import { MEETING_WAITING_ROOM } from "./meeting-waiting-room";
import { NOVA_ONBOARDING } from "./onboarding";

import { NOVA_ROOM_CONTROLS } from "./room-controls";

const STUDIO_HTML = NOVA_HTML.replace(/NOVA Studio/gi, "FX-ROOMCALL").replace("</body>", () => COMMAND_CENTER_LAYOUT + MEETING_WAITING_ROOM + NOVA_ONBOARDING + NOVA_ROOM_CONTROLS + ONLINE_ROOMS + PANEL + STAGE_TOOLS + "</body>");

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const hosts = new Set(["user18fx.com", "www.user18fx.com", "userfx-web.vercel.app", process.env.VERCEL_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL, process.env.NOVA_ALLOWED_HOST].filter(Boolean));
  const local = process.env.NODE_ENV !== "production" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "X-Frame-Options": "SAMEORIGIN", "Referrer-Policy": "no-referrer" };
  const denied = () => new Response("Access required. Return to USER FX and verify your access code.", { status: 401, headers });
  if (!local && (url.protocol !== "https:" || !hosts.has(url.hostname))) return denied();
  try {
    const response = await fetch(new URL("/api/access-session", url.origin), {
      headers: { Accept: "application/json", Cookie: request.headers.get("cookie") || "" },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(7000),
    });
    if (!response.ok || (await response.json()).authenticated !== true) return denied();
  } catch { return denied(); }
  return new Response(STUDIO_HTML, { headers: { ...headers, "Content-Type": "text/html; charset=utf-8", "Content-Security-Policy": "frame-ancestors 'self'", "Permissions-Policy": "camera=(self), microphone=(self), display-capture=()" } });
}
