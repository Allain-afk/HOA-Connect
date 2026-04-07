import { PieChart, Pie, Cell, Legend, Tooltip, ResponsiveContainer } from "recharts";
import { Skeleton } from "../../components/ui/Table";

const COLORS = {
  paid:    "#10b981",    // Emerald
  pending: "#f59e0b",    // Amber
  overdue: "#ef4444",    // Red
  partial: "#f97316",    // Orange
  void:    "#94a3b8",    // Slate
};

export function CollectionRateChart({ data, loading }) {
  const chartData = data
    ? Object.entries(data)
        .filter(([key]) => key in COLORS)
        .map(([key, value]) => ({ name: key.charAt(0).toUpperCase() + key.slice(1), value: Number(value), key }))
        .filter((d) => d.value > 0)
    : [];

  return (
    <div className="bg-white p-8 rounded-[32px] shadow-[0_12px_40px_rgba(37,99,235,0.03)] border border-slate-50 h-full flex flex-col">
      <div className="flex items-center justify-between mb-8">
        <h3 className="text-xl font-bold tracking-tight text-slate-900">Invoice Status Breakdown</h3>
      </div>
      <div className="flex-1 w-full relative min-h-[260px]">
        {loading ? (
          <Skeleton className="absolute inset-0 w-full h-full rounded-2xl" />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={65}
                outerRadius={95}
                paddingAngle={4}
                dataKey="value"
                stroke="none"
              >
                {chartData.map((entry) => (
                  <Cell key={entry.key} fill={COLORS[entry.key] ?? "#94a3b8"} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value, name) => [`${value} invoices`, name]}
                contentStyle={{
                  borderRadius: 16,
                  border: "1px solid #f1f5f9",
                  boxShadow: "0 10px 25px rgba(0,0,0,0.05)",
                  fontSize: 12,
                  fontWeight: 600,
                  fontFamily: "sans-serif"
                }}
              />
              <Legend
                wrapperStyle={{ fontSize: 11, paddingTop: 16, fontWeight: 600 }}
                iconType="circle"
                verticalAlign="bottom"
                formatter={(value) => <span style={{ color: "#64748b" }}>{value}</span>}
              />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
