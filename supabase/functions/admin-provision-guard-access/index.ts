// @ts-nocheck
// Admin-only endpoint that provisions a guard auth user in three steps:
//   1. Create auth.users with a one-time temporary password
//   2. Insert profiles row with role='guard'
//   3. Insert guard_assignments row scoping the guard to the admin's HOA
// On any post-create failure we delete the user to avoid orphaned auth rows.
import { createClient } from "npm:@supabase/supabase-js@2";
import { readObject, stringFields } from "../_shared/security.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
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

async function deleteUser(serviceClient: ReturnType<typeof createClient>, userId: string) {
  const { error } = await serviceClient.auth.admin.deleteUser(userId);
  if (error) console.error("Failed to rollback provisioned guard", userId, error.message);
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
    return jsonResponse({ error: "Function secrets are not configured." }, 500);
  }

  const authorization = request.headers.get("Authorization");
  if (!authorization) return jsonResponse({ error: "Missing authorization header." }, 401);

  let payload: { email?: string; display_name?: string };
  try {
    payload = await readObject(request);
    if (!payload || !stringFields(payload, ["email", "display_name"])) throw new Error("Invalid body");
  } catch {
    return jsonResponse({ error: "Invalid JSON body." }, 400);
  }

  const email = payload.email ? normalizeEmail(payload.email) : "";
  const displayName = payload.display_name?.trim();
  if (!email || !isValidEmail(email)) {
    return jsonResponse({ error: "A valid email is required." }, 400);
  }
  if (!displayName) {
    return jsonResponse({ error: "Guard display name is required." }, 400);
  }

  const authClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const serviceClient = createClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: { user }, error: authError } = await authClient.auth.getUser();
  if (authError || !user) {
    return jsonResponse({ error: "You must be signed in." }, 401);
  }

  const { data: callerProfile } = await serviceClient
    .from("profiles")
    .select("id, role, hoa_id")
    .eq("id", user.id)
    .single();

  if (!callerProfile || callerProfile.role !== "admin" || !callerProfile.hoa_id) {
    return jsonResponse({ error: "Only HOA admins can provision guard access." }, 403);
  }

  const temporaryPassword = generateTemporaryPassword();
  const { data: createdUser, error: createUserError } = await serviceClient.auth.admin.createUser({
    email,
    password: temporaryPassword,
    email_confirm: true,
    user_metadata: { full_name: displayName },
    app_metadata: { role: "guard", hoa_id: callerProfile.hoa_id },
  });

  if (createUserError || !createdUser?.user) {
    const message = errorMessage(createUserError, "Guard access could not be created.");
    const status = /already|registered|exists|duplicate/i.test(message) ? 409 : 400;
    return jsonResponse({ error: message }, status);
  }

  const userId = createdUser.user.id;

  const { error: profileError } = await serviceClient
    .from("profiles")
    .upsert(
      { id: userId, hoa_id: callerProfile.hoa_id, full_name: displayName, role: "guard" },
      { onConflict: "id" },
    );

  if (profileError) {
    await deleteUser(serviceClient, userId);
    return jsonResponse({ error: "Guard profile could not be initialized." }, 500);
  }

  const { error: assignmentError } = await serviceClient
    .from("guard_assignments")
    .insert({
      user_id: userId,
      hoa_id: callerProfile.hoa_id,
      display_name: displayName,
      created_by: callerProfile.id,
    });

  if (assignmentError) {
    await deleteUser(serviceClient, userId);
    return jsonResponse({ error: "Guard assignment could not be created." }, 500);
  }

  return jsonResponse({
    user_id: userId,
    email,
    display_name: displayName,
    temporary_password: temporaryPassword,
  });
});
