import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
// Supabase now issues publishable keys (preferred) — falls back to legacy anon key
const supabaseKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY ??
  import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.warn(
    "⚠️  Supabase env vars not set. Copy .env.example to .env and fill in your project credentials."
  );
}

export const supabase = createClient(supabaseUrl ?? "", supabaseKey ?? "");
