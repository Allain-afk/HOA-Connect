// @ts-nocheck
// Public, unauthenticated mock payment endpoint. Keyed by an opaque
// payment_token UUID embedded in a per-invoice QR code. The token is the
// only credential — guard rails:
//   * token must resolve to exactly one invoice
//   * already-paid invoices are idempotent no-ops
//   * service role is used server-side; never exposed to the browser
import { createClient } from "npm:@supabase/supabase-js@2";
import { readObject, stringFields, mockPaymentsAllowed } from "../_shared/security.ts";

// Production + local dev origins. Anything else gets a same-origin response
// (no Access-Control-Allow-Origin header) so the browser blocks the request.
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

const ALLOWED_METHODS = new Set(["gcash", "maya", "bpi"]);

function jsonResponse(request: Request, body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeadersFor(request), "Content-Type": "application/json" },
  });
}

function buildReference(method: string, invoiceId: string) {
  const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `MOCK-${method.toUpperCase()}-${invoiceId.slice(0, 8).toUpperCase()}-${suffix}`;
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

  let body: { token?: string; action?: string; method?: string };
  try {
    body = await readObject(request);
    if (!body || !stringFields(body, ["token", "action", "method"])) throw new Error("Invalid body");
  } catch {
    return jsonResponse(request, { ok: false, error: "Invalid JSON body." }, 400);
  }

  const token = body.token?.trim();
  const action = body.action?.trim();
  const method = (body.method ?? "gcash").trim().toLowerCase();

  if (!token) return jsonResponse(request, { ok: false, error: "Missing payment token." }, 400);
  if (!action || !["lookup", "pay"].includes(action)) {
    return jsonResponse(request, { ok: false, error: "action must be 'lookup' or 'pay'." }, 400);
  }
  if (action === "pay" && !ALLOWED_METHODS.has(method)) {
    return jsonResponse(request, { ok: false, error: "method must be one of: gcash, maya, bpi." }, 400);
  }

  const sb = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  if (!await mockPaymentsAllowed(sb)) {
    return jsonResponse(request, { ok: false, error: "Demo checkout is disabled. Contact your HOA office to record a payment." }, 403);
  }

  const { data: invoice, error: invoiceError } = await sb
    .from("invoices")
    .select(
      "id, hoa_id, resident_id, period_label, total_due, status, due_date, residents!invoices_resident_id_fkey(unit_number, owner_name)"
    )
    .eq("payment_token", token)
    .maybeSingle();

  if (invoiceError) {
    return jsonResponse(request, { ok: false, error: "Could not look up invoice." }, 500);
  }
  if (!invoice) {
    return jsonResponse(request, { ok: false, error: "Invalid or expired payment link." }, 404);
  }

  const { data: paymentRows, error: paymentsError } = await sb
    .from("payments")
    .select("amount_paid")
    .eq("invoice_id", invoice.id);

  if (paymentsError) {
    return jsonResponse(request, { ok: false, error: "Could not compute balance." }, 500);
  }

  const paidAmount = (paymentRows ?? []).reduce(
    (sum, row) => sum + (Number(row.amount_paid) || 0),
    0
  );
  const totalDue = Number(invoice.total_due) || 0;
  const remaining = Math.max(totalDue - paidAmount, 0);

  if (action === "lookup") {
    return jsonResponse(request, {
      ok: true,
      invoice_id: invoice.id,
      period_label: invoice.period_label,
      due_date: invoice.due_date,
      total_due: totalDue,
      amount_paid: paidAmount,
      remaining,
      status: invoice.status,
      resident: {
        unit_number: invoice.residents?.unit_number ?? null,
        owner_name: invoice.residents?.owner_name ?? null,
      },
    });
  }

  // action === "pay"
  if (invoice.status === "void") {
    return jsonResponse(request, { ok: false, error: "This invoice has been voided." }, 409);
  }
  if (invoice.status === "paid" || remaining <= 0) {
    return jsonResponse(request, {
      ok: true,
      already_paid: true,
      invoice_id: invoice.id,
      status: "paid",
    });
  }

  const referenceNo = buildReference(method, invoice.id);

  const { data: inserted, error: insertError } = await sb
    .from("payments")
    .insert({
      hoa_id: invoice.hoa_id,
      invoice_id: invoice.id,
      resident_id: invoice.resident_id,
      amount_paid: remaining,
      payment_method: method,
      reference_no: referenceNo,
      recorded_by: "mock-pay-public",
      notes: `Mock QR payment via ${method.toUpperCase()}`,
    })
    .select("id, amount_paid, paid_at")
    .single();

  if (insertError || !inserted) {
    return jsonResponse(
      request,
      { ok: false, error: insertError?.message ?? "Could not record payment." },
      500
    );
  }

  await sb
    .from("invoices")
    .update({ payment_token_used_at: new Date().toISOString() })
    .eq("id", invoice.id);

  return jsonResponse(request, {
    ok: true,
    invoice_id: invoice.id,
    payment_id: inserted.id,
    reference_no: referenceNo,
    amount_paid: Number(inserted.amount_paid) || remaining,
    paid_at: inserted.paid_at,
    method,
  });
});
