// @ts-nocheck
import { createClient } from "npm:@supabase/supabase-js@2";
import { readObject, stringFields } from "../_shared/security.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type ProvisionRequest = {
  resident_id?: string;
  email?: string;
  full_name?: string;
};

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

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function generateTemporaryPassword() {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const values = crypto.getRandomValues(new Uint32Array(12));
  return Array.from(values, (value) => alphabet[value % alphabet.length]).join("");
}

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

async function cleanupProvisionedUser(
  serviceClient: ReturnType<typeof createClient>,
  userId: string,
) {
  const { error } = await serviceClient.auth.admin.deleteUser(userId);
  if (error) {
    console.error("Failed to rollback provisioned user", userId, error.message);
  }
}

Deno.serve(async (request: Request) => {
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

  let payload: ProvisionRequest;
  try {
    payload = await readObject(request);
    if (!payload || !stringFields(payload, ["resident_id", "email", "full_name"])) throw new Error("Invalid body");
  } catch (_error) {
    return jsonResponse({ error: "Invalid JSON body." }, 400);
  }

  const residentId = payload.resident_id?.trim();
  const email = payload.email ? normalizeEmail(payload.email) : "";
  const fullName = payload.full_name?.trim();

  if (!residentId) {
    return jsonResponse({ error: "resident_id is required." }, 400);
  }

  if (!email || !isValidEmail(email)) {
    return jsonResponse({ error: "A valid resident email is required." }, 400);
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
    return jsonResponse({ error: "You must be signed in to provision resident access." }, 401);
  }

  const { data: callerProfile, error: callerProfileError } = await serviceClient
    .from("profiles")
    .select("id, role, hoa_id")
    .eq("id", user.id)
    .single();

  if (callerProfileError || !callerProfile) {
    return jsonResponse({ error: "Admin profile could not be resolved." }, 403);
  }

  if (callerProfile.role !== "admin" || !callerProfile.hoa_id) {
    return jsonResponse({ error: "Only HOA admins can create resident access." }, 403);
  }

  const { data: resident, error: residentError } = await serviceClient
    .from("residents")
    .select("id, hoa_id, user_id, owner_name, email")
    .eq("id", residentId)
    .single();

  if (residentError || !resident) {
    return jsonResponse({ error: "Resident record not found." }, 404);
  }

  if (resident.hoa_id !== callerProfile.hoa_id) {
    return jsonResponse({ error: "Resident does not belong to your HOA." }, 403);
  }

  if (resident.user_id) {
    return jsonResponse({ error: "Resident access is already provisioned." }, 409);
  }

  const displayName = fullName || resident.owner_name;
  const temporaryPassword = generateTemporaryPassword();

  const { data: createdUser, error: createUserError } = await serviceClient.auth.admin.createUser({
    email,
    password: temporaryPassword,
    email_confirm: true,
    user_metadata: { full_name: displayName },
    app_metadata: { role: "resident", hoa_id: callerProfile.hoa_id },
  });

  if (createUserError || !createdUser.user) {
    const message = errorMessage(createUserError, "Resident access could not be created.");
    const status = /already|registered|exists|duplicate/i.test(message) ? 409 : 400;
    return jsonResponse({ error: message }, status);
  }

  const provisionedUserId = createdUser.user.id;

  const { error: profileUpsertError } = await serviceClient
    .from("profiles")
    .upsert(
      {
        id: provisionedUserId,
        hoa_id: callerProfile.hoa_id,
        full_name: displayName,
        role: "resident",
      },
      { onConflict: "id" },
    );

  if (profileUpsertError) {
    await cleanupProvisionedUser(serviceClient, provisionedUserId);
    return jsonResponse({ error: "Resident profile could not be initialized." }, 500);
  }

  const { data: linkedResident, error: residentUpdateError } = await serviceClient
    .from("residents")
    .update({
      user_id: provisionedUserId,
      email,
      requires_password_change: true,
      password_changed_at: null,
    })
    .eq("id", resident.id)
    .eq("hoa_id", callerProfile.hoa_id)
    .is("user_id", null)
    .select("id")
    .single();

  if (residentUpdateError || !linkedResident) {
    await cleanupProvisionedUser(serviceClient, provisionedUserId);
    return jsonResponse({ error: "Resident record could not be linked to the new login." }, 500);
  }

  return jsonResponse({
    user_id: provisionedUserId,
    email,
    temporary_password: temporaryPassword,
  });
});
