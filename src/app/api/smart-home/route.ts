import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { getSmartDevices, setSmartDevice } from "@/lib/services/smart-home";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function authorized(request: NextRequest) {
  const secret = process.env.SMART_HOME_ACCESS_KEY;
  const supplied = request.headers.get("x-smart-home-key") || "";
  if (!secret || secret.length < 24) return false;
  const a = Buffer.from(secret), b = Buffer.from(supplied);
  return a.length === b.length && timingSafeEqual(a, b);
}

function json(value: object, status = 200) {
  return NextResponse.json(value, { status, headers: { "Cache-Control": "no-store" } });
}

export async function GET(request: NextRequest) {
  if (!authorized(request)) return json({ error: "Enter your dashboard access key." }, 401);
  try { return json({ devices: await getSmartDevices() }); }
  catch { return json({ error: "Alexa unavailable. Check session configuration." }, 503); }
}

export async function POST(request: NextRequest) {
  if (!authorized(request)) return json({ error: "Access denied." }, 401);
  if (!request.headers.get("content-type")?.startsWith("application/json")) return json({ error: "Invalid request." }, 415);
  try {
    const { id, action } = await request.json();
    if (typeof id !== "string" || typeof action !== "string") return json({ error: "Invalid action." }, 400);
    await setSmartDevice(id, action);
    return json({ success: true });
  } catch { return json({ error: "Device command failed." }, 400); }
}
