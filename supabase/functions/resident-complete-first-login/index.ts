// @ts-nocheck
import { createClient } from "npm:@supabase/supabase-js@2";
import { readObject, stringFields } from "../_shared/security.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type CompleteFirstLoginRequest = {
  new_password?: string;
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

function isStrongPassword(password: string) {
  return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{10,72}$/.test(password);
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

  let payload: CompleteFirstLoginRequest;
  try {
    payload = await readObject(request);
    if (!payload || !stringFields(payload, ["new_password"])) throw new Error("Invalid body");
  } catch (_error) {
    return jsonResponse({ error: "Invalid JSON body." }, 400);
  }

  const newPassword = payload.new_password ?? "";

  if (!isStrongPassword(newPassword)) {
    return jsonResponse(
      {
        error:
          "Password must be 10 to 72 characters and include at least one uppercase letter, one lowercase letter, and one number.",
      },
      400,
    );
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
    return jsonResponse({ error: "You must be signed in to update your password." }, 401);
  }

  const { data: resident, error: residentError } = await serviceClient
    .from("residents")
    .select("id, user_id, hoa_id, status, requires_password_change")
    .eq("user_id", user.id)
    .single();

  if (residentError || !resident) {
    return jsonResponse({ error: "Resident account is not linked to this login." }, 404);
  }

  const { data: profile } = await serviceClient.from("profiles").select("role,hoa_id").eq("id", user.id).single();
  if (profile?.role !== "resident" || profile.hoa_id !== resident.hoa_id) {
    return jsonResponse({ error: "Resident access could not be verified." }, 403);
  }

  if (resident.status !== "active") {
    return jsonResponse({ error: "Only active resident accounts can complete setup." }, 403);
  }

  if (!resident.requires_password_change) {
    return jsonResponse({
      success: true,
      requires_password_change: false,
      message: "Password setup is already complete.",
    });
  }

  const { error: passwordUpdateError } = await serviceClient.auth.admin.updateUserById(user.id, {
    password: newPassword,
  });

  if (passwordUpdateError) {
    return jsonResponse({ error: passwordUpdateError.message ?? "Password update failed." }, 400);
  }

  const { error: updateResidentError } = await serviceClient
    .from("residents")
    .update({
      requires_password_change: false,
      password_changed_at: new Date().toISOString(),
    })
    .eq("id", resident.id)
    .eq("user_id", user.id);

  if (updateResidentError) {
    return jsonResponse({ error: "Password was updated, but resident setup state could not be saved." }, 500);
  }

  return jsonResponse({
    success: true,
    requires_password_change: false,
  });
});
