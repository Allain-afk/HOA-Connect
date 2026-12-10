/**
 * Vercel Cron / Serverless endpoint that pings Supabase's `ping_keepalive` RPC
 * so the free-tier PostgreSQL database records activity and stays unpaused.
 */
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed." });
  }

  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret && req.headers.authorization !== `Bearer ${cronSecret}`) {
    return res.status(401).json({ error: "Unauthorized." });
  }

  const supabaseUrl = (
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    ""
  ).replace(/\/+$/, "");

  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    "";

  if (!supabaseUrl || !supabaseKey) {
    return res
      .status(500)
      .json({ error: "Supabase environment variables are not configured." });
  }

  try {
    const headers = {
      "Content-Type": "application/json",
      apikey: supabaseKey,
    };
    // Only include Authorization: Bearer for legacy 3-part JWT keys;
    // opaque sb_publishable_/sb_secret_ keys must only be sent via `apikey`.
    if (supabaseKey.split(".").length === 3) {
      headers.Authorization = `Bearer ${supabaseKey}`;
    }

    const response = await fetch(`${supabaseUrl}/rest/v1/rpc/ping_keepalive`, {
      method: "POST",
      headers,
      body: "{}",
    });

    const payload = await response.json().catch(() => null);

    if (!response.ok) {
      return res.status(502).json({
        ok: false,
        status: response.status,
        error:
          payload?.message ||
          payload?.error ||
          "Supabase keepalive RPC failed.",
      });
    }

    return res.status(200).json({ ok: true, supabase: payload });
  } catch (err) {
    return res.status(502).json({
      ok: false,
      error: err?.message || "Failed to reach Supabase.",
    });
  }
}
