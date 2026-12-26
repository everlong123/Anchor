import { AlertCircle, ChevronDown, Database, ExternalLink, FileText } from "lucide-react";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { evidenceGroups, sourceDomId, timestampMs, type EvidenceGroup, type EvidenceItem } from "@/lib/agentPresentation";
import type { ToolCallTrace } from "@/types/agent";

const labels: Record<string, [string, string]> = {
  query_stock_data: ["Giá và khối lượng", "Price and volume"],
  query_historical_price: ["Giá theo phiên", "Historical price"],
  calculate_indicators: ["Chỉ báo kỹ thuật", "Technical indicators"],
  forecast_stock: ["Dự báo giá", "Price forecast"],
  compare_models: ["So sánh mô hình", "Model comparison"],
  compare_five_session_paths: ["Đối chiếu dự báo", "Forecast comparison"],
  run_backtest: ["Mô phỏng chiến lược", "Strategy simulation"],
  get_market_summary: ["Tổng quan thị trường", "Market overview"],
};

function dateLabel(value: unknown, vi: boolean): string | null {
  if (typeof value !== "string" || !value) return null;
  const ms = timestampMs(value);
  if (!Number.isFinite(ms)) return null;
  return new Intl.DateTimeFormat(vi ? "vi-VN" : "en-GB", {
    day: "2-digit", month: "2-digit", year: "numeric",
    ...(/^\d{4}-\d{2}-\d{2}$/.test(value) ? { timeZone: "UTC" } : { hour: "2-digit", minute: "2-digit" }),
  }).format(ms);
}

function provider(value: unknown, vi: boolean): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  if (/^yahoo(_finance)?$/i.test(value)) return "Yahoo Finance";
  if (/^(gold|silver|bronze|lakehouse)$/i.test(value)) return vi ? "Kho dữ liệu Anchor" : "Anchor data warehouse";
  if (value.length > 180 || /[{}\\/]|:\/\//.test(value)) return null;
  return value;
}

function groupTitle(group: EvidenceGroup, vi: boolean): string {
  return labels[group.toolName]?.[vi ? 0 : 1] ?? (vi ? "Tra cứu dữ liệu" : "Data lookup");
}

function itemView(item: EvidenceItem, vi: boolean) {
  const sourceName = provider(item.source, vi) ?? (item.sourceLayer ? (vi ? "Kho dữ liệu Anchor" : "Anchor data warehouse") : null);
  const title = provider(item.title, vi) ?? labels[item.toolName]?.[vi ? 0 : 1] ?? (vi ? "Tài liệu tham chiếu" : "Reference material");
  const session = dateLabel(item.session, vi);
  const received = dateLabel(item.received, vi);
  const url = typeof item.url === "string" && /^https?:\/\//i.test(item.url) ? item.url : null;
  return { sourceName, title, session, received, url };
}

function openSource(target: string) {
  const node = document.getElementById(target);
  if (!node) return;
  let parent = node.parentElement;
  while (parent) {
    if (parent instanceof HTMLDetailsElement) parent.open = true;
    parent = parent.parentElement;
  }
  requestAnimationFrame(() => node.scrollIntoView({ block: "nearest" }));
}

export function AnswerSources({ tools, messageKey }: { tools: ToolCallTrace[]; messageKey: string }) {
  const vi = useI18n().locale === "vi";
  const [open, setOpen] = useState(false);
  const groups = evidenceGroups(tools);
  useEffect(() => {
    const onHash = () => {
      if (window.location.hash === `#${sourceDomId(messageKey, 1)}` || window.location.hash.startsWith(`#agent-source-${messageKey}-`)) {
        setOpen(true);
      }
    };
    onHash();
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [messageKey]);
  const detailCount = groups.reduce((count, group) => count + group.items.length, 0);
  const incomplete = groups.some(group => group.failed || group.unavailable);
  return (
    <details className="agent-sources" open={open} onToggle={event => setOpen(event.currentTarget.open)}>
      <summary>
        <Database size={15} />
        <span>{vi ? "Nguồn và bằng chứng" : "Sources and evidence"}</span>
        <span className="agent-source-count" title={vi ? `${groups.length} nhóm tra cứu, ${detailCount} tài liệu` : `${groups.length} lookup groups, ${detailCount} documents`}>
          {groups.length}
        </span>
        {incomplete && <span className="agent-source-warning"><AlertCircle size={13} />{vi ? "Tra cứu chưa đầy đủ" : "Some data unavailable"}</span>}
        <ChevronDown size={14} className="agent-source-chevron" />
      </summary>
      <p className="agent-source-count-note">{vi ? `${groups.length} nhóm tra cứu · ${detailCount} mục chi tiết` : `${groups.length} lookup groups · ${detailCount} detail items`}</p>
      <ol className="agent-source-groups">
        {groups.map(group => {
          const id = sourceDomId(messageKey, group.id);
          const symbol = typeof group.symbol === "string" ? group.symbol : null;
          return (
            <li key={id} id={id} className="agent-source-group">
              <div className="agent-source-group-heading">
                <span className="agent-source-number">E{group.id}</span>
                <strong>{groupTitle(group, vi)}</strong>
                {symbol && <span>{symbol}</span>}
              </div>
              {group.failed ? <p className="agent-source-warning"><AlertCircle size={14} />{vi ? "Không nhận được dữ liệu từ lần tra cứu này. Câu trả lời có thể chưa đầy đủ." : "No data was returned from this lookup. The answer may be incomplete."}</p>
                : group.unavailable ? <p className="agent-source-empty">{vi ? "Chưa có bằng chứng chi tiết cho nhóm tra cứu này." : "No detailed evidence was returned for this lookup."}</p>
                : <ol className="agent-source-documents">{group.items.map((item, index) => {
                  const view = itemView(item, vi);
                  return <li key={`${item.toolName}-${index}`}>
                    <span className="agent-source-document-number">{group.items.length > 1 ? index + 1 : "·"}</span>
                    <div className="agent-source-body">
                      <div className="agent-source-title"><strong>{view.title}</strong>{typeof item.symbol === "string" && <span>{item.symbol}</span>}{view.url && <a href={view.url} target="_blank" rel="noopener noreferrer" aria-label={vi ? "Mở nguồn dữ liệu" : "Open source"}><ExternalLink size={14} /></a>}</div>
                      {!item.title && <p><FileText size={13} />{view.sourceName ?? (vi ? "Chưa ghi nhận tên nguồn" : "Source name not recorded")}</p>}
                      {typeof item.excerpt === "string" && <p className="agent-source-excerpt">{item.excerpt}</p>}
                      <dl>{view.session && <div><dt>{vi ? "Mốc dữ liệu" : "Data as of"}</dt><dd>{view.session}</dd></div>}{view.received && <div><dt>{vi ? "Tiếp nhận dữ liệu" : "Data received"}</dt><dd>{view.received}</dd></div>}</dl>
                      {!view.session && !view.received && <p className="agent-source-missing">{vi ? "Nguồn chưa cung cấp mốc thời gian dữ liệu." : "This source does not provide a data timestamp."}</p>}
                    </div>
                  </li>;
                })}</ol>}
              <button type="button" className="agent-source-back" onClick={() => openSource(id)}>{vi ? "Giữ vị trí đọc" : "Keep reading position"}</button>
            </li>
          );
        })}
      </ol>
    </details>
  );
}
