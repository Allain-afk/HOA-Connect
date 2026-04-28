// @ts-nocheck
// Public, unauthenticated visitor check-in endpoint.
// Keyed by an opaque access_token UUID embedded in a per-pass QR code.
// The token is the only credential.
//   * lookup  -> returns pass metadata + computed status (valid/expired/revoked/exhausted)
//   * submit  -> inserts a row into visitor_logs (always, even for invalid passes,
//                so the guardhouse has a record of attempted denials)
import { createClient } from "npm:@supabase/supabase-js@2";

const ALLOWED_ORIGINS = new Set([
  "https://hoa.allainafk.dev",
  "http://localhost:5173",
  "http://localhost:4173",
]);

function corsHeadersFor(request: Request) {
  const origin = request.headers.get("Origin") ?? "";
  const headers: Record<string, string> = {
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    Vary: "Origin",
  };
  if (ALLOWED_ORIGINS.has(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }
  return headers;
}

const ALLOWED_PURPOSES = new Set(["delivery", "meeting", "guest", "service", "other"]);

function jsonResponse(request: Request, body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeadersFor(request), "Content-Type": "application/json" },
  });
}

function clamp(value: unknown, max: number) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, max);
}

function clientIp(request: Request) {
  const header = request.headers.get("x-forwarded-for") ?? "";
  return header.split(",")[0]?.trim() || null;
}

function computePassStatus(pass: any, now: Date): "valid" | "expired" | "revoked" {
  if (pass.status === "revoked") return "revoked";
  const from = new Date(pass.valid_from);
  const until = new Date(pass.valid_until);
  if (now < from || now > until) return "expired";
  return "valid";
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeadersFor(request) });
  }
  if (request.method !== "POST") {
    return jsonResponse(request, { ok: false, error: "Method not allowed." }, 405);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(request, { ok: false, error: "Function secrets are not configured." }, 500);
  }

  let body: any;
  try {
    body = await request.json();
  } catch {
    return jsonResponse(request, { ok: false, error: "Invalid JSON body." }, 400);
  }

  const token = typeof body.token === "string" ? body.token.trim() : "";
  const action = typeof body.action === "string" ? body.action.trim() : "";

  if (!token) return jsonResponse(request, { ok: false, error: "Missing access token." }, 400);
  if (!["lookup", "submit"].includes(action)) {
    return jsonResponse(request, { ok: false, error: "action must be 'lookup' or 'submit'." }, 400);
  }

  const sb = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: pass, error: passError } = await sb
    .from("visitor_passes")
    .select("id, hoa_id, label, unit_number, valid_from, valid_until, max_uses, status, hoa:hoa_id(name)")
    .eq("access_token", token)
    .maybeSingle();

  if (passError) {
    console.error("visitor_passes lookup failed", passError);
    return jsonResponse(
      request,
      { ok: false, error: `Could not look up pass: ${passError.message ?? "unknown error"}` },
      500
    );
  }
  if (!pass) {
    return jsonResponse(request, { ok: false, error: "Invalid or unknown QR code." }, 404);
  }

  const now = new Date();
  let computedStatus: "valid" | "expired" | "revoked" | "exhausted" = computePassStatus(pass, now);

  if (computedStatus === "valid" && pass.max_uses != null) {
    const { count } = await sb
      .from("visitor_logs")
      .select("*", { count: "exact", head: true })
      .eq("pass_id", pass.id)
      .eq("pass_status_at_entry", "valid");
    if ((count ?? 0) >= pass.max_uses) computedStatus = "exhausted";
  }

  if (action === "lookup") {
    return jsonResponse(request, {
      ok: true,
      hoa_name: pass.hoa?.name ?? null,
      pass: {
        label: pass.label,
        unit_number: pass.unit_number,
        valid_from: pass.valid_from,
        valid_until: pass.valid_until,
        max_uses: pass.max_uses,
        status: computedStatus,
      },
    });
  }

  // action === "submit"
  const visitorName = clamp(body.visitor_name, 80);
  const purpose = typeof body.purpose === "string" ? body.purpose.trim().toLowerCase() : "";
  const unitNumber = clamp(body.unit_number, 20);
  const vehiclePlate = clamp(body.vehicle_plate, 15);
  const phone = clamp(body.phone, 20);

  if (!visitorName) {
    return jsonResponse(request, { ok: false, error: "Visitor name is required." }, 400);
  }
  if (!ALLOWED_PURPOSES.has(purpose)) {
    return jsonResponse(request, { ok: false, error: "Purpose is required." }, 400);
  }
  if (!unitNumber) {
    return jsonResponse(request, { ok: false, error: "Unit number is required." }, 400);
  }

  const { data: log, error: insertError } = await sb
    .from("visitor_logs")
    .insert({
      hoa_id: pass.hoa_id,
      pass_id: pass.id,
      visitor_name: visitorName,
      purpose,
      unit_number: unitNumber,
      vehicle_plate: vehiclePlate,
      phone,
      pass_status_at_entry: computedStatus,
      recorded_via: "qr-self-checkin",
      ip_address: clientIp(request),
      user_agent: request.headers.get("user-agent"),
    })
    .select("id, entered_at")
    .single();

  if (insertError || !log) {
    return jsonResponse(
      request,
      { ok: false, error: insertError?.message ?? "Could not record entry." },
      500
    );
  }

  return jsonResponse(request, {
    ok: true,
    log_id: log.id,
    entered_at: log.entered_at,
    status: computedStatus,
    pass_label: pass.label,
    unit_number: pass.unit_number,
  });
});
