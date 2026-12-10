import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BarChart3 } from "lucide-react";
import { Card, CardHeader } from "../../components/ui/Card";
import { EmptyState, ErrorState, Skeleton } from "../../components/ui/States";
import { formatPHP } from "../../lib/formatters";

// Expected is the muted reference; collected carries the accent.
const SERIES = [
  { key: "expected", label: "Expected", color: "#94a3b8" },
  { key: "collected", label: "Collected", color: "#2563eb" },
];

// Round axis steps (1, 2, 2.5 or 5 × a power of ten).
function axisTicks(max) {
  if (!max) return [0, 1000];
  const rough = max / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].find((factor) => factor * power >= rough) * power;
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, index) => index * step);
}

const compact = new Intl.NumberFormat("en-PH", { notation: "compact", maximumFractionDigits: 1 });

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  const rate = Number(row.expected) > 0 ? Math.round((Number(row.collected) / Number(row.expected)) * 100) : null;

  return (
    <div className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs shadow-elevated">
      <p className="font-semibold text-slate-900">{label}</p>
      {SERIES.map((series) => (
        <p key={series.key} className="mt-1 flex items-center justify-between gap-6 text-slate-600">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm" style={{ background: series.color }} />
            {series.label}
          </span>
          <span className="font-medium tabular-nums text-slate-900">{formatPHP(row[series.key])}</span>
        </p>
      ))}
      {rate !== null && <p className="mt-1.5 border-t border-slate-100 pt-1.5 text-slate-600">{rate}% of expected</p>}
    </div>
  );
}

export function RevenueChart({ data, loading, error, onRetry }) {
  const rows = data ?? [];
  const ticks = axisTicks(Math.max(0, ...rows.flatMap((row) => SERIES.map((series) => Number(row[series.key] ?? 0)))));

  const legend = (
    <ul className="flex items-center gap-4 text-xs text-slate-600">
      {SERIES.map((series) => (
        <li key={series.key} className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm" style={{ background: series.color }} aria-hidden="true" />
          {series.label}
        </li>
      ))}
    </ul>
  );

  return (
    <Card className="flex h-full flex-col">
      <CardHeader title="Monthly collections" description="Last 6 months · fully paid invoices against total billed" action={legend} />
      {loading ? (
        <div className="p-5">
          <Skeleton className="h-64 w-full" />
        </div>
      ) : error ? (
        <ErrorState title="Could not load collections" error={error} onRetry={onRetry} />
      ) : rows.length === 0 ? (
        <EmptyState icon={BarChart3} title="No billing history yet" description="Collections appear here after the first billing run." />
      ) : (
        <figure className="min-w-0 flex-1 px-2 pb-3 pt-5 sm:px-4">
          <div aria-hidden="true">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={rows} barGap={2} barCategoryGap="28%" margin={{ top: 4, right: 4, bottom: 0, left: 0 }} accessibilityLayer={false}>
                <CartesianGrid stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="period" tick={{ fontSize: 12, fill: "#475569" }} tickLine={false} axisLine={{ stroke: "#cbd5e1" }} minTickGap={4} />
                <YAxis
                  ticks={ticks}
                  domain={[0, ticks[ticks.length - 1]]}
                  tick={{ fontSize: 12, fill: "#475569" }}
                  tickFormatter={(value) => `₱${compact.format(value)}`}
                  tickLine={false}
                  axisLine={false}
                  width={48}
                />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: "#f1f5f9" }} />
                {SERIES.map((series) => (
                  <Bar key={series.key} dataKey={series.key} fill={series.color} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="sr-only">
          <table>
            <caption>Expected and collected amounts by month</caption>
            <thead>
              <tr>
                <th scope="col">Month</th>
                {SERIES.map((series) => <th key={series.key} scope="col">{series.label}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.period}>
                  <th scope="row">{row.period}</th>
                  {SERIES.map((series) => <td key={series.key}>{formatPHP(row[series.key])}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </figure>
      )}
    </Card>
  );
}
