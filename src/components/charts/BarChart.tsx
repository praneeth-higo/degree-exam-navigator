import { BarChart as RechartsBarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import type { ChartPoint } from "@/lib/portal-types";
import { chartColor, type ChartToken } from "./chart-tokens";
import { ChartTooltip } from "./ChartTooltip";

export function BarChart({ data, token, currency = false }: { data: readonly ChartPoint[]; token: ChartToken; currency?: boolean }) {
  return <div className="chart-frame" role="img" aria-label="Bar chart"><ResponsiveContainer width="100%" height="100%">
    <RechartsBarChart data={[...data]} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
      <CartesianGrid vertical={false} stroke={chartColor("neutral")} strokeOpacity={0.18} strokeDasharray="3 4" />
      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: chartColor("neutral"), fontSize: 10 }} dy={8} />
      <YAxis axisLine={false} tickLine={false} tick={{ fill: chartColor("neutral"), fontSize: 10 }} tickFormatter={(value: number) => currency ? `${Math.round(value / 1000)}k` : String(value)} />
      <Tooltip content={<ChartTooltip />} cursor={false} />
      <Bar name={currency ? "Fees paid (₹)" : "Count"} dataKey="value" fill={chartColor(token)} radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive={false} />
    </RechartsBarChart>
  </ResponsiveContainer></div>;
}