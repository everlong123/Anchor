import test from "node:test";
import assert from "node:assert/strict";
import { answerEvidence, evidenceGroups, evidenceSymbols, historyGroup, sourceDomId, storedTurnPair, timestampMs } from "../src/lib/agentPresentation.ts";

const stored = { id: 12, session_id: "saved", user_message: "Compare", assistant_message: "Answer",
  tool_name: "query_stock_data,calculate_indicators", tool_arguments: '[{"symbol":"AAPL"},{"symbol":"MSFT"}]',
  tool_result: '[{"symbol":"AAPL","received_at":"2026-12-20T11:00:00Z"},{"symbol":"MSFT","error":"Unavailable"}]',
  feedback: "up", feedback_reason: null, created_at: "2026-12-20T12:00:00Z" };

test("saved conversations preserve feedback, source evidence and parallel tool arguments", () => {
  const turns = storedTurnPair(stored);
  assert.equal(turns.length, 2);
  assert.equal(turns[1].feedback, "up");
  assert.equal(turns[1].tools[0].tool_result.received_at, "2026-12-20T11:00:00Z");
  assert.equal(turns[1].tools[1].tool_arguments.symbol, "MSFT");
  assert.equal(turns[1].tools[1].error, "Unavailable");
  assert.deepEqual(evidenceSymbols(turns[1].tools), ["AAPL"]);
});

test("old and truncated history never prevents the transcript opening", () => {
  for (const value of [null, '{"partial":', '[{"symbol":"AAPL"}]\n…[truncated]']) {
    const turns = storedTurnPair({ ...stored, tool_result: value });
    assert.equal(turns[1].content, "Answer");
    assert.deepEqual(evidenceSymbols(turns[1].tools), []);
  }
  assert.equal(storedTurnPair({ ...stored, assistant_message: null }).length, 1);
});

test("header symbols come only from successful returned evidence, not request arguments", () => {
  assert.deepEqual(evidenceSymbols([
    { tool_arguments: { symbol: "AAPL" }, tool_result: { symbol: "MSFT" } },
    { tool_result: { symbol: "MSFT" } },
    { tool_result: { symbol: "GOOG" }, error: "failed" },
    { tool_result: { symbol: "FPT", error: "missing" } },
  ]), ["MSFT"]);
  assert.deepEqual(evidenceSymbols(), []);
});

test("retrieved documents retain source names, links, timestamps and excerpts", () => {
  const sources = answerEvidence([{ tool_name: "search_documents", tool_result: {
    symbol: "TEST", received_at: "2026-12-23T10:00:00Z", documents: [
      { source: "Anchor · Glossary", text: "A definition", url: "https://example.com/guide" },
      { source: "News provider", text: "News evidence", published: "2026-12-22T08:00:00Z" },
    ],
  } }]);
  assert.equal(sources.length, 2);
  assert.equal(sources[0].title, "Anchor · Glossary");
  assert.equal(sources[0].url, "https://example.com/guide");
  assert.equal(sources[0].excerpt, "A definition");
  assert.equal(sources[1].session, "2026-12-22T08:00:00Z");
  assert.equal(sources[0].received, "2026-12-23T10:00:00Z");
  assert.equal(sources[0].symbol, "TEST");
});

test("citations keep trace group numbers when earlier lookups fail", () => {
  const groups = evidenceGroups([
    { tool_name: "search_documents", error: "failed", tool_result: { error: "failed" } },
    { tool_name: "search_documents", tool_result: { documents: [
      { source: "News provider", text: "Evidence one" },
      { source: "News provider", text: "Evidence two" },
      { source: "News provider", text: "Evidence three" },
    ] } },
    { tool_name: "query_stock_data", tool_result: { symbol: "FPT", latest_session: "2026-12-24", last_close: 100 } },
  ]);
  assert.deepEqual(groups.map(group => group.id), [1, 2, 3]);
  assert.equal(groups[0].items.length, 0);
  assert.equal(groups[1].items.length, 3);
  assert.equal(groups[2].items.length, 1);
  assert.equal(sourceDomId("turn-42", 2), "agent-source-turn-42-2");
});
test("unavailable and failed evidence is omitted rather than numbered as a source", () => {
  assert.deepEqual(answerEvidence([{ tool_name: "search_documents", tool_result: { documents: [] } }]), []);
  assert.deepEqual(answerEvidence([{ tool_name: "query_stock_data", tool_result: null }]), []);
  assert.deepEqual(answerEvidence([{ tool_name: "search_documents", error: "failed", tool_result: { documents: [{ source: "stale" }] } }]), []);
});

test("market evidence keeps the source metadata even when optional values are absent", () => {
  const [source] = answerEvidence([{ tool_name: "query_stock_data", tool_result: {
    symbol: "ACAD", source: "Yahoo Finance", source_layer: "gold", latest_session: "2026-12-22",
  } }]);
  assert.equal(source.title, null);
  assert.equal(source.source, "Yahoo Finance");
  assert.equal(source.sourceLayer, "gold");
  assert.equal(source.symbol, "ACAD");
  assert.equal(source.session, "2026-12-22");
});

test("history grouping respects local calendar days and UTC server timestamps", () => {
  const now = new Date(2026, 11, 22, 12);
  assert.equal(historyGroup(new Date(2026, 11, 22, 1).toISOString(), now), "today");
  assert.equal(historyGroup(new Date(2026, 11, 16, 1).toISOString(), now), "week");
  assert.equal(historyGroup(new Date(2026, 11, 15, 23).toISOString(), now), "older");
  assert.equal(historyGroup(null, now), "older");
  assert.equal(timestampMs("2026-12-22T10:00:00"), Date.parse("2026-12-22T10:00:00Z"));
});
