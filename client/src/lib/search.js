// Turns user text into a safe PostgREST `or` filter. Characters that are part of
// the filter grammar are dropped so input cannot add or alter conditions.
export function ilikeAny(columns, text) {
  const term = text.replace(/[,()"\\%*]/g, " ").trim();
  if (!term) return null;
  return columns.map((column) => `${column}.ilike."*${term}*"`).join(",");
}
