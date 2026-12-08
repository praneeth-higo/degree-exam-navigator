export type ChartToken = "theory" | "lab" | "online" | "pass" | "fail" | "neutral";
export const chartColor = (token: ChartToken) => `var(--${token})`;