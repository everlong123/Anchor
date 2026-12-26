import type { ChatTurn, StoredTurn, ToolCallTrace } from "../types/agent";

export function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown> : {};
}

function parseStored(value: string | null): unknown {
  if (!value) return null;
  try { return JSON.parse(value); } catch { return null; }
}

// Stored traces are parallel arrays. Older or truncated records remain readable.
export function storedTurnPair(row: StoredTurn): ChatTurn[] {
  const turns: ChatTurn[] = [];
  if (row.user_message) turns.push({ role: "user", content: row.user_message });
  if (!row.assistant_message) return turns;
  const names = row.tool_name?.split(",").filter(Boolean) ?? [];
  const results = parseStored(row.tool_result);
  const argumentsValue = parseStored(row.tool_arguments);
  const tools: ToolCallTrace[] = names.map((tool_name, index) => {
    const tool_result = Array.isArray(results) ? results[index] : results;
    const error = asRecord(tool_result).error;
    return {
      tool_name,
      tool_arguments: asRecord(Array.isArray(argumentsValue) ? argumentsValue[index] : argumentsValue),
      tool_result,
      error: typeof error === "string" ? error : null,
    };
  });
  turns.push({ role: "assistant", content: row.assistant_message, id: row.id,
    feedback: row.feedback, feedback_reason: row.feedback_reason, tools });
  return turns;
}

export interface EvidenceItem {
  toolName: string;
  title: string | null;
  source: unknown;
  sourceLayer: string | null;
  symbol: unknown;
  url: unknown;
  excerpt: string | null;
  session: unknown;
  received: unknown;
  failed: boolean;
  unavailable: boolean;
}

export interface EvidenceGroup {
  /** Stable one-based trace position. It intentionally does not renumber after filtering. */
  id: number;
  toolName: string;
  symbol: unknown;
  failed: boolean;
  unavailable: boolean;
  items: EvidenceItem[];
}

export function sourceDomId(messageKey: string, groupId: number): string {
  return `agent-source-${messageKey}-${groupId}`;
}

// Preserve the backend trace position: E2 always means the second tool trace,
// even when E1 failed or returned no documents. Documents remain children of
// their group instead of becoming new citation numbers.
export function evidenceGroups(tools: ToolCallTrace[]): EvidenceGroup[] {
  return tools.map((tool, index) => {
    const result = asRecord(tool.tool_result);
    const documents = Array.isArray(result.documents) ? result.documents.map(asRecord) : [];
    const failed = Boolean(tool.error || result.error);
    const unavailable = !Object.keys(result).length || (Array.isArray(result.documents) && !documents.length);
    const items = failed || unavailable ? [] : (documents.length ? documents : [result]).map(document => {
      const isToolResult = document === result;
      const title = typeof document.source === "string" && document.source.trim() ? document.source : null;
      const excerpt = typeof document.text === "string" && document.text.trim() ? document.text : null;
      return {
        toolName: tool.tool_name,
        title: isToolResult ? null : title,
        source: title ?? (typeof result.source === "string" ? result.source : null),
        sourceLayer: typeof result.source_layer === "string" ? result.source_layer : null,
        symbol: document.symbol ?? result.symbol,
        url: document.url ?? document.source_url,
        excerpt: isToolResult ? null : excerpt,
        session: document.published ?? document.period ?? document.latest_session
          ?? document.last_timestamp ?? document.input_data_end,
        received: document.received_at ?? result.received_at,
        failed,
        unavailable,
      } satisfies EvidenceItem;
    });
    return {
      id: index + 1,
      toolName: tool.tool_name,
      symbol: result.symbol,
      failed,
      unavailable,
      items,
    };
  });
}

// Retrieval tools return documents; market tools return one structured result.
// This flattened view remains for compact consumers and tests. Citation UI uses
// evidenceGroups so it never loses the original trace position.
export function answerEvidence(tools: ToolCallTrace[]): EvidenceItem[] {
  return evidenceGroups(tools).flatMap(group => group.items);
}

export function timestampMs(value: string | null): number {
  if (!value) return NaN;
  return Date.parse(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(value) || /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? value : `${value}Z`);
}

export function historyGroup(value: string | null, now = new Date()): "today" | "week" | "older" {
  const timestamp = timestampMs(value);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  if (timestamp >= today) return "today";
  const week = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6).getTime();
  return timestamp >= week ? "week" : "older";
}

// A header badge must describe returned evidence, never the global selection.
export function evidenceSymbols(tools: ToolCallTrace[] = []): string[] {
  return [...new Set(tools.filter(tool => !tool.error && !asRecord(tool.tool_result).error)
    .map(tool => asRecord(tool.tool_result).symbol)
    .filter((value): value is string => typeof value === "string" && value.length > 0))];
}
