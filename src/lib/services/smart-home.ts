import "server-only";

export interface SmartDevice {
  id: string;
  name: string;
  state: string;
  kind: "light" | "switch" | "media_player";
  brightness?: number;
}

async function request(path: string, method = "GET", body?: object) {
  const cookie = process.env.ALEXA_COOKIE;
  const csrf = process.env.ALEXA_CSRF;
  if (!cookie || !csrf) throw new Error("Alexa session is not configured.");
  const response = await fetch("https://alexa.amazon.com" + path, {
    method, headers: { Cookie: cookie, csrf, "Content-Type": "application/json", Accept: "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error("Alexa session or request failed.");
  return response.json();
}

type Appliance = { applianceId: string; friendlyName?: string; applianceTypes?: string[]; actions?: string[] };
type State = { entity: { entityId: string }; capabilityStates?: string[] };
async function discover(): Promise<Appliance[]> {
  const data = await request("/api/phoenix");
  const root = typeof data.networkDetail === "string" ? JSON.parse(data.networkDetail) : data.networkDetail;
  const found = new Map<string, Appliance>();
  function visit(value: unknown) {
    if (!value || typeof value !== "object") return;
    const node = value as Record<string, unknown>;
    if (typeof node.applianceId === "string" && Array.isArray(node.actions) &&
        node.actions.includes("turnOn") && node.actions.includes("turnOff")) {
      const device = node as unknown as Appliance;
      const types = device.applianceTypes || [];
      if (types.some(t => /LIGHT|SMARTPLUG|SMART_PLUG|SWITCH/i.test(t))) found.set(device.applianceId, device);
    }
    Object.values(node).forEach(visit);
  }
  visit(root);
  return Array.from(found.values());
}

export async function getSmartDevices(): Promise<SmartDevice[]> {
  const appliances = await discover();
  const states = appliances.length ? await request("/api/phoenix/state", "POST", {
    stateRequests: appliances.map(d => ({ entityId: d.applianceId, entityType: "APPLIANCE" })),
  }) : { deviceStates: [] };
  return appliances.map(d => {
    const entry = (states.deviceStates || []).find((s: State) => s.entity.entityId === d.applianceId);
    let state = "unknown", brightness: number | undefined;
    for (const raw of entry?.capabilityStates || []) {
      try {
        const p = JSON.parse(raw);
        if (p.name === "powerState" && ["ON", "OFF"].includes(p.value)) state = p.value.toLowerCase();
        if (p.name === "brightness" && typeof p.value === "number") brightness = p.value;
      } catch { /* Ignore malformed capability data. */ }
    }
    return { id: d.applianceId, name: d.friendlyName || d.applianceId, state,
      kind: (d.applianceTypes || []).some(t => /LIGHT/i.test(t)) ? "light" : "switch", brightness };
  });
}

export async function setSmartDevice(id: string, action: string) {
  if (!["turn_on", "turn_off"].includes(action)) throw new Error("Unsupported action.");
  const device = (await discover()).find(d => d.applianceId === id);
  if (!device) throw new Error("Unknown device.");
  const result = await request("/api/phoenix/state", "PUT", {
    controlRequests: [{ entityId: id, entityType: "APPLIANCE", parameters: { action: action === "turn_on" ? "turnOn" : "turnOff" } }],
  });
  if (result.errors?.length || !result.controlResponses?.length) throw new Error("Alexa rejected command.");
}
