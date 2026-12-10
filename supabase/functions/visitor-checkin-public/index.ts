import { createClient } from "npm:@supabase/supabase-js@2";
import { readObject, stringFields, UUID } from "../_shared/security.ts";

const origins = new Set((Deno.env.get("PUBLIC_APP_ORIGINS") ??
  "https://hoa.allainafk.dev,http://localhost:5173,http://localhost:4173").split(",").map((s) => s.trim()));

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("Origin") ?? "";
  const headers: Record<string, string> = {
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin",
    "Cache-Control": "no-store", "Content-Type": "application/json",
  };
  if (origins.has(origin)) headers["Access-Control-Allow-Origin"] = origin;
  const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });
  if (request.method === "OPTIONS") return new Response("ok", { headers });
  if (request.method !== "POST") return reply({ ok: false, error: "Method not allowed." }, 405);
  const body = await readObject(request);
  if (!body || !stringFields(body, ["token","action","visitor_name","purpose","unit_number","vehicle_plate","phone"])) {
    return reply({ ok: false, error: "Invalid request body." }, 400);
  }
  const token = String(body.token ?? "").trim();
  const action = body.action;
  if (!UUID.test(token) || (action !== "lookup" && action !== "submit")) {
    return reply({ ok: false, error: "Invalid token or action." }, 400);
  }
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) return reply({ ok: false, error: "Function is not configured." }, 503);
  const sb = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
  for (const [bucket, limit] of [[`visitor:global:${action}`, 1000], [`visitor:${token}:${action}`, 120]] as const) {
    const { data, error } = await sb.rpc("allow_public_request", { p_bucket: bucket, p_limit: limit, p_window_seconds: 60 });
    if (error) return reply({ ok: false, error: "Check-in is temporarily unavailable." }, 503);
    if (!data) return reply({ ok: false, error: "Too many requests. Please try again shortly." }, 429);
  }
  const { data, error } = await sb.rpc("visitor_checkin", {
    p_token: token, p_action: action, p_name: body.visitor_name ?? null,
    p_purpose: typeof body.purpose === "string" ? body.purpose.trim().toLowerCase() : null,
    p_unit: body.unit_number ?? null, p_vehicle: body.vehicle_plate ?? null,
    p_phone: body.phone ?? null, p_user_agent: request.headers.get("user-agent"),
  });
  if (error) {
    return reply({ ok: false, error: error.code === "22023" ? "Check your visitor details and try again." : "Could not record entry." }, error.code === "22023" ? 400 : 500);
  }
  return reply(data, data?.ok ? 200 : 404);
});
