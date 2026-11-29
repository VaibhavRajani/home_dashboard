import "server-only";

export interface SmartDevice {
  id: string;
  name: string;
  state: string;
  kind: "light" | "switch" | "media_player";
  brightness?: number;
}

async function request(path: string, body?: object) {
  const url = process.env.HOME_ASSISTANT_URL;
  const token = process.env.HOME_ASSISTANT_TOKEN;
  if (!url || !token) throw new Error("Smart home is not configured.");
  const response = await fetch(url.replace(/\/$/, "") + "/api/" + path, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("Home Assistant request failed.");
  return response.json();
}

export async function getSmartDevices(): Promise<SmartDevice[]> {
  const allowed = (process.env.SMART_HOME_ENTITIES || "").split(",").map(s => s.trim()).filter(Boolean);
  const states = await request("states") as Array<{ entity_id: string; state: string; attributes: { friendly_name?: string; brightness?: number } }>;
  return states.filter(s => allowed.includes(s.entity_id) && /^(light|switch|media_player)\.[a-z0-9_]+$/.test(s.entity_id)).map(s => ({
    id: s.entity_id,
    name: s.attributes.friendly_name || s.entity_id,
    state: s.state,
    kind: s.entity_id.split(".")[0] as SmartDevice["kind"],
    brightness: typeof s.attributes.brightness === "number" ? Math.round(s.attributes.brightness / 255 * 100) : undefined,
  }));
}

export async function setSmartDevice(id: string, action: string) {
  const device = (await getSmartDevices()).find(d => d.id === id);
  if (!device || device.kind === "media_player" || !["turn_on", "turn_off"].includes(action) || !["on", "off"].includes(device.state)) throw new Error("Unsupported device action.");
  await request("services/" + device.kind + "/" + action, { entity_id: id });
}
