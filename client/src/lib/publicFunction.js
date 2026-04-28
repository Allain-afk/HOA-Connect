import { supabaseUrl, supabaseKey } from "./supabase";

// Calls a Supabase Edge Function deployed with `--no-verify-jwt`. Sends ONLY
// the publishable/anon key as `apikey` — never an Authorization header — so
// any leftover Supabase session JWT in the browser's localStorage cannot
// poison the request and trigger an "Invalid JWT" response from the gateway.
export async function callPublicFunction(name, body) {
  if (!supabaseUrl || !supabaseKey) {
    throw new Error("Supabase env vars are not configured.");
  }

  let res;
  try {
    res = await fetch(`${supabaseUrl}/functions/v1/${name}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: supabaseKey,
      },
      body: JSON.stringify(body ?? {}),
    });
  } catch (err) {
    throw new Error(`Could not reach ${name}: ${err.message}`);
  }

  let payload = null;
  try {
    payload = await res.json();
  } catch {
    /* non-JSON response */
  }

  if (!res.ok) {
    throw new Error(payload?.error ?? `Function ${name} failed (${res.status}).`);
  }
  return payload;
}
