import { LineChart as RechartsLineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import type { ChartPoint } from "@/lib/portal-types";
import { chartColor, type ChartToken } from "./chart-tokens";
import { ChartTooltip } from "./ChartTooltip";

export function LineChart({ data, token }: { data: readonly ChartPoint[]; token: ChartToken }) {
  return <div className="chart-frame" role="img" aria-label="Academic performance chart"><ResponsiveContainer width="100%" height="100%">
    <RechartsLineChart data={[...data]} margin={{ top: 12, right: 22, left: -20, bottom: 0 }}>
      <CartesianGrid vertical={false} stroke={chartColor("neutral")} strokeOpacity={0.18} strokeDasharray="3 4" />
      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: chartColor("neutral"), fontSize: 10 }} dy={8} />
      <YAxis domain={[6, 10]} ticks={[6, 7, 8, 9, 10]} axisLine={false} tickLine={false} tick={{ fill: chartColor("neutral"), fontSize: 10 }} />
      <Tooltip content={<ChartTooltip />} />
      <Line name="CGPA" type="monotone" dataKey="value" stroke={chartColor(token)} strokeWidth={2.5} dot={{ r: 4, fill: chartColor(token), strokeWidth: 0 }} activeDot={{ r: 6 }} isAnimationActive={false} />
    </RechartsLineChart>
  </ResponsiveContainer></div>;
}