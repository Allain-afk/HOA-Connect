export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function readObject(request: Request): Promise<Record<string, unknown> | null> {
  // Bound the actual streamed body, even if Content-Length is missing or false.
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 8192) { await reader.cancel(); return null; }
      chunks.push(value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
    const value = JSON.parse(new TextDecoder().decode(bytes));
    return value && typeof value === "object" && !Array.isArray(value) ? value : null;
  } catch { return null; }
}

export function stringFields(body: Record<string, unknown>, names: string[]) {
  return names.every((name) => body[name] === undefined || typeof body[name] === "string");
}

export async function mockPaymentsAllowed(client: any) {
  if (Deno.env.get("ALLOW_MOCK_PAYMENTS") !== "true") return false;
  const { data, error } = await client.rpc("mock_payments_enabled");
  return !error && data === true;
}
