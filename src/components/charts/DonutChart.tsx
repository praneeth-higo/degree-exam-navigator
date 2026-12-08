import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import type { ChartPoint } from "@/lib/portal-types";
import { chartColor, type ChartToken } from "./chart-tokens";
import { ChartTooltip } from "./ChartTooltip";

export function DonutChart({ data, tokens }: { data: readonly ChartPoint[]; tokens: readonly ChartToken[] }) {
  const total = data.reduce((sum, point) => sum + point.value, 0);
  const rate = total ? Math.round(((data[0]?.value ?? 0) / total) * 100) : 0;
  return <><div className="donut-frame" role="img" aria-label={`Pass rate: ${rate}%`}>
    <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={[...data]} dataKey="value" nameKey="name" innerRadius={70} outerRadius={90} startAngle={90} endAngle={-270} stroke="none" isAnimationActive={false}>
      {data.map((point, index) => <Cell key={point.name} fill={chartColor(tokens[index] ?? "neutral")} />)}
    </Pie><Tooltip content={<ChartTooltip />} /></PieChart></ResponsiveContainer>
    <div className="donut-center"><strong>{rate}%</strong><span>Pass rate</span></div>
  </div><div className="chart-legend justify-center">{data.map((point, index) => <span key={point.name} className="inline-flex items-center gap-2">
    <svg width="8" height="8" aria-hidden="true"><rect width="8" height="8" rx="2" fill={chartColor(tokens[index] ?? "neutral")} /></svg>{point.name} · {point.value}%
  </span>)}</div></>;
}