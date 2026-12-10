// PostgREST caps every response (1000 rows by default), so lists that must be
// complete are read in chunks. `buildQuery` returns a fresh, ordered query.
export async function fetchAll(buildQuery, chunk = 1000) {
  const rows = [];
  for (;;) {
    const { data, error } = await buildQuery().range(rows.length, rows.length + chunk - 1);
    if (error) throw error;
    rows.push(...data);
    if (data.length < chunk) return rows;
  }
}
