"use client";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export type BarDatum = { label: string; value: number };

/**
 * Single-series magnitude chart: one hue (gold), no legend, thin bars with a
 * 4px rounded data end, recessive grid, hover tooltip. Paired with a data table
 * by callers so values are never conveyed by the chart alone.
 */
export function SimpleBarChart({ data, ariaLabel, height = 240 }: { data: BarDatum[]; ariaLabel: string; height?: number }) {
  return (
    <div role="img" aria-label={ariaLabel} className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }} barCategoryGap="30%">
          <CartesianGrid vertical={false} stroke="#22382B" strokeDasharray="0" />
          <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: "#2E4A39" }} tick={{ fill: "#94A3B8", fontSize: 11 }} interval={0} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: "#94A3B8", fontSize: 11 }} width={48} />
          <Tooltip
            cursor={{ fill: "rgba(212,175,55,0.08)" }}
            contentStyle={{ background: "#1A2F24", border: "1px solid #2E4A39", borderRadius: 8, color: "#F8FAFC", fontSize: 12 }}
            labelStyle={{ color: "#94A3B8" }}
            itemStyle={{ color: "#F8FAFC" }}
            formatter={(v) => [String(v), "Count"]}
          />
          <Bar dataKey="value" fill="#D4AF37" maxBarSize={24} radius={[4, 4, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
