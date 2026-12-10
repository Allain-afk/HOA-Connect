// @ts-nocheck
import { createClient } from "npm:@supabase/supabase-js@2";
import { readObject, stringFields, mockPaymentsAllowed } from "../_shared/security.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type MockPayRequest = {
  invoice_id?: string;
  provider?: string;
  mock_reference?: string;
};

const ALLOWED_PROVIDERS = new Set(["gcash", "maya", "bpi"]);

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

function normalizeProvider(input: string) {
  return input.trim().toLowerCase();
}

function buildReference(provider: string, invoiceId: string, fallbackReference?: string) {
  if (fallbackReference?.trim()) return fallbackReference.trim();
  const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `MOCK-${provider.toUpperCase()}-${invoiceId.slice(0, 8).toUpperCase()}-${suffix}`;
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const supabaseServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceRoleKey) {
    return jsonResponse({ error: "Supabase function secrets are not configured." }, 500);
  }

  const authorization = request.headers.get("Authorization");
  if (!authorization) {
    return jsonResponse({ error: "Missing authorization header." }, 401);
  }

  let payload: MockPayRequest;
  try {
    payload = await readObject(request);
    if (!payload || !stringFields(payload, ["invoice_id", "provider", "mock_reference"])) throw new Error("Invalid body");
  } catch (_error) {
    return jsonResponse({ error: "Invalid JSON body." }, 400);
  }

  const invoiceId = payload.invoice_id?.trim();
  const provider = payload.provider ? normalizeProvider(payload.provider) : "";

  if (!invoiceId) {
    return jsonResponse({ error: "invoice_id is required." }, 400);
  }

  if (!provider || !ALLOWED_PROVIDERS.has(provider)) {
    return jsonResponse({ error: "provider must be one of: gcash, maya, bpi." }, 400);
  }

  const authClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const serviceClient = createClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const {
    data: { user },
    error: authError,
  } = await authClient.auth.getUser();

  if (authError || !user) {
    return jsonResponse({ error: "You must be signed in to confirm payment." }, 401);
  }

  if (!await mockPaymentsAllowed(serviceClient)) {
    return jsonResponse({ error: "Demo checkout is disabled. Contact your HOA office to record a payment." }, 403);
  }

  const { data: resident, error: residentError } = await serviceClient
    .from("residents")
    .select("id, hoa_id, owner_name, status")
    .eq("user_id", user.id)
    .single();

  if (residentError || !resident) {
    return jsonResponse({ error: "Resident account is not linked to this login." }, 404);
  }

  if (resident.status !== "active") {
    return jsonResponse({ error: "Only active residents can submit payment confirmation." }, 403);
  }

  const { data: invoice, error: invoiceError } = await serviceClient
    .from("invoices")
    .select("id, hoa_id, resident_id, period_label, total_due, status")
    .eq("id", invoiceId)
    .eq("hoa_id", resident.hoa_id)
    .eq("resident_id", resident.id)
    .single();

  if (invoiceError || !invoice) {
    return jsonResponse({ error: "Invoice was not found for your resident account." }, 404);
  }

  if (["paid", "void"].includes(invoice.status)) {
    return jsonResponse({ error: "This invoice is not payable." }, 409);
  }

  const { data: paymentTotals, error: totalsError } = await serviceClient
    .from("payments")
    .select("amount_paid")
    .eq("invoice_id", invoice.id);

  if (totalsError) {
    return jsonResponse({ error: "Could not compute invoice payment balance." }, 500);
  }

  const paidAmount = (paymentTotals ?? []).reduce((sum, row) => sum + (Number(row.amount_paid) || 0), 0);
  const totalDue = Number(invoice.total_due) || 0;
  const remainingAmount = Math.max(totalDue - paidAmount, 0);

  if (remainingAmount <= 0) {
    return jsonResponse({
      success: true,
      invoice_id: invoice.id,
      payment_status: "already_paid",
      amount_paid: 0,
      payment_method: provider,
    });
  }

  const referenceNo = buildReference(provider, invoice.id, payload.mock_reference);

  const { data: duplicate, error: duplicateError } = await serviceClient
    .from("payments")
    .select("id, amount_paid")
    .eq("invoice_id", invoice.id)
    .eq("reference_no", referenceNo)
    .maybeSingle();

  if (duplicateError) {
    return jsonResponse({ error: "Could not verify duplicate payment submissions." }, 500);
  }

  if (duplicate) {
    return jsonResponse({
      success: true,
      invoice_id: invoice.id,
      payment_id: duplicate.id,
      payment_status: "duplicate_confirmed",
      amount_paid: Number(duplicate.amount_paid) || 0,
      payment_method: provider,
      reference_no: referenceNo,
    });
  }

  const { data: insertedPayment, error: insertError } = await serviceClient
    .from("payments")
    .insert({
      hoa_id: resident.hoa_id,
      invoice_id: invoice.id,
      resident_id: resident.id,
      amount_paid: remainingAmount,
      payment_method: provider,
      reference_no: referenceNo,
      recorded_by: "resident-portal-mock",
      notes: `Mock QR payment confirmation via ${provider.toUpperCase()}`,
    })
    .select("id, amount_paid, paid_at")
    .single();

  if (insertError || !insertedPayment) {
    return jsonResponse({ error: insertError?.message ?? "Could not record payment." }, 500);
  }

  return jsonResponse({
    success: true,
    invoice_id: invoice.id,
    invoice_label: invoice.period_label,
    payment_id: insertedPayment.id,
    amount_paid: Number(insertedPayment.amount_paid) || remainingAmount,
    payment_method: provider,
    reference_no: referenceNo,
    paid_at: insertedPayment.paid_at,
  });
});
