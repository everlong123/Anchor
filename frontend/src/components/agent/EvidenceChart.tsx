import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { asRecord } from "@/lib/agentPresentation";
import { useI18n } from "@/lib/i18n";
import type { ToolCallTrace } from "@/types/agent";

// The current contract returns comparable model errors, not price time series.
// Only plot actual comparable rows; never reconstruct prices from summary values.
export function EvidenceChart({ tools }: { tools: ToolCallTrace[] }) {
  const vi = useI18n().locale === "vi";
  const [table, setTable] = useState(false);
  const comparisons = tools.filter(tool => tool.tool_name === "compare_models" && !tool.error)
    .map(tool => asRecord(tool.tool_result))
    .filter(data => Array.isArray(data.models) && Number(data.comparison_points) >= 2);
  if (!comparisons.length) return null;
  return <>{comparisons.map((data, index) => {
    const rows = (data.models as unknown[]).map(asRecord)
      .filter((row): row is Record<string, unknown> & { model_name: string; mae: number } =>
        typeof row.model_name === "string" && typeof row.mae === "number" && Number.isFinite(row.mae) && row.mae >= 0)
      .map(row => ({ name: row.model_name.replace(/_/g, " "), mae: row.mae }));
    if (rows.length < 2) return null;
    const title = vi ? "Sai số dự báo theo mô hình (MAE)" : "Forecast error by model (MAE)";
    return <figure className="agent-evidence-chart" key={index} aria-label={title}><figcaption><div><strong>{title}</strong><p>{typeof data.symbol === "string" ? `${data.symbol} · ` : ""}{data.comparison_points as number}{vi ? " phiên đối chiếu · Thấp hơn là tốt hơn" : " comparison sessions · Lower is better"}</p></div><button onClick={() => setTable(value => !value)} aria-pressed={table}>{table ? (vi ? "Biểu đồ" : "Chart") : (vi ? "Bảng dữ liệu" : "Data table")}</button></figcaption>
      {table ? <div className="agent-markdown-table-wrap" tabIndex={0} role="region" aria-label={title}><table className="agent-markdown-table"><thead><tr><th>{vi ? "Mô hình" : "Model"}</th><th className="text-right">MAE</th></tr></thead><tbody>{rows.map(row => <tr key={row.name}><th scope="row">{row.name}</th><td className="text-right">{row.mae.toLocaleString(vi ? "vi-VN" : "en-US", { maximumFractionDigits: 4 })}</td></tr>)}</tbody></table></div>
        : <div style={{ height: Math.max(150, rows.length * 46 + 35) }}><ResponsiveContainer width="100%" height="100%"><BarChart data={rows} layout="vertical" margin={{ top: 8, bottom: 0, right: 25, left: 0 }} accessibilityLayer><CartesianGrid horizontal={false} stroke="hsl(var(--hairline))" /><XAxis type="number" tickLine={false} axisLine={false} fontSize={11} stroke="hsl(var(--muted))" /><YAxis type="category" dataKey="name" width={125} tickLine={false} axisLine={false} tick={{ fill: "hsl(var(--secondary))", fontSize: 11 }} /><Tooltip cursor={{ fill: "hsl(var(--surface-2))" }} contentStyle={{ background: "hsl(var(--surface))", border: "1px solid hsl(var(--hairline))", borderRadius: 8, color: "hsl(var(--ink))" }} itemStyle={{ color: "hsl(var(--ink))" }} formatter={(value: number) => [value.toLocaleString(vi ? "vi-VN" : "en-US", { maximumFractionDigits: 4 }), "MAE"]} /><Bar dataKey="mae" name="MAE" fill="var(--agent-chart-blue)" barSize={18} radius={[0, 4, 4, 0]} isAnimationActive={false} /></BarChart></ResponsiveContainer></div>}
    </figure>;
  })}</>;
}
