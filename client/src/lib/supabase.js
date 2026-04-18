import { createClient } from "@supabase/supabase-js";

export const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
// Supabase now issues publishable keys (preferred) and falls back to the legacy anon key.
export const supabaseKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY ??
  import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.warn(
    "Supabase env vars not set. Copy .env.example to .env and fill in your project credentials."
  );
}

export const supabase = createClient(supabaseUrl ?? "", supabaseKey ?? "");

function getProjectRef(url) {
  try {
    return new URL(url).hostname.split(".")[0] ?? null;
  } catch {
    return null;
  }
}

function formatFunctionInvokeError(name, error, payload) {
  const projectRef = supabaseUrl ? getProjectRef(supabaseUrl) : null;
  const deploymentHint = projectRef
    ? ` Deploy it with: supabase functions deploy ${name} --project-ref ${projectRef}`
    : "";

  if (error?.message?.includes("Failed to send a request to the Edge Function")) {
    return `Edge Function "${name}" is not reachable from this project.${deploymentHint}`;
  }

  return (
    payload?.error ??
    payload?.message ??
    error?.message ??
    `Function ${name} failed.`
  );
}

export async function invokeSupabaseFunction(name, body) {
  if (!supabaseUrl || !supabaseKey) {
    throw new Error("Supabase env vars are not configured.");
  }

  const { data, error } = await supabase.functions.invoke(name, {
    body,
  });

  if (error) {
    const payload = await error.context?.json?.().catch(() => null);
    throw new Error(formatFunctionInvokeError(name, error, payload));
  }

  return data;
}
