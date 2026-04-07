import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { formatPHP } from "../../lib/formatters";
import { Skeleton } from "../../components/ui/Table";

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-100 rounded-2xl shadow-xl p-4 text-xs font-sans">
      <p className="font-bold text-slate-900 mb-3">{label}</p>
      {payload.map((p) => (
        <div key={p.dataKey} className="flex items-center gap-2 mb-1.5">
          <div className="h-2 w-2 rounded-full" style={{ backgroundColor: p.fill }} />
          <span className="text-slate-500 font-medium">{p.name}:</span>
          <span className="font-extrabold" style={{ color: p.fill }}>{formatPHP(p.value)}</span>
        </div>
      ))}
    </div>
  );
};

export function RevenueChart({ data, loading }) {
  return (
    <div className="bg-white p-8 rounded-[32px] shadow-[0_12px_40px_rgba(37,99,235,0.03)] border border-slate-50 h-full flex flex-col">
      <div className="flex items-center justify-between mb-8">
        <h3 className="text-xl font-bold tracking-tight text-slate-900">Monthly Collections</h3>
        <span className="text-[10px] uppercase tracking-widest font-bold text-slate-400">Last 6 months</span>
      </div>
      <div className="flex-1 w-full relative min-h-[260px]">
        {loading ? (
          <Skeleton className="absolute inset-0 w-full h-full rounded-2xl" />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data ?? []} barGap={4}>
              <defs>
                <linearGradient id="colCollected" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563eb" />
                  <stop offset="100%" stopColor="#1e40af" />
                </linearGradient>
                <linearGradient id="colExpected" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#eff6ff" />
                  <stop offset="100%" stopColor="#dbeafe" />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="period" tick={{ fontSize: 11, fill: "#94a3b8", fontWeight: 600, fontFamily: "sans-serif" }} axisLine={false} tickLine={false} tickMargin={12} />
              <YAxis tick={{ fontSize: 11, fill: "#94a3b8", fontWeight: 600, fontFamily: "sans-serif" }} axisLine={false} tickLine={false} tickMargin={12}
                tickFormatter={(v) => `₱${(v / 1000).toFixed(0)}k`} />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(241,245,249,0.5)", radius: [8,8,0,0] }} />
              <Legend wrapperStyle={{ fontSize: 11, paddingTop: 20, fontWeight: 600 }}
                iconType="circle"
                formatter={(value) => <span style={{ color: "#64748b" }}>{value}</span>} />
              <Bar dataKey="expected" name="Expected" fill="url(#colExpected)" radius={[6, 6, 0, 0]} maxBarSize={32} />
              <Bar dataKey="collected" name="Collected" fill="url(#colCollected)" radius={[6, 6, 0, 0]} maxBarSize={32} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
