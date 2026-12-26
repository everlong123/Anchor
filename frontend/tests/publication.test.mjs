import test from "node:test";
import assert from "node:assert/strict";
import { displayAttempts, priceRefreshInProgress, publishedSymbols } from "../src/lib/publication.ts";

const universe = ["AR", "AAPL", "HNG", "NO_VERSION"];

test("a restarted stage stops the old timer without hiding failures or another live stage", () => {
  const interrupted = Object.freeze({ stage: "gold", attempt: 1, status: "RUNNING", elapsed_seconds: 32525, over_budget: true });
  const retry = { ...interrupted, attempt: 2, status: "PARTIAL_SUCCESS", elapsed_seconds: 2702, over_budget: false };
  const failed = { ...interrupted, stage: "settle", status: "FAILED" };
  const active = { ...failed, attempt: 2, status: "RUNNING" };
  assert.deepEqual(displayAttempts([retry, interrupted, failed, active]), [
    retry, { ...interrupted, status: "SUPERSEDED", elapsed_seconds: null, over_budget: null }, failed, active,
  ]);
  assert.deepEqual(displayAttempts([interrupted, active]), [interrupted, active]);
});

test("only a live, unfinished price release explains stale prices as updating", () => {
  const run = { scheduler: "healthy", state: "running", tasks: { commit_snapshot: "pending" } };
  assert.equal(priceRefreshInProgress(run), true);
  assert.equal(priceRefreshInProgress({ ...run, scheduler: "unknown" }), false);
  assert.equal(priceRefreshInProgress({ ...run, state: "failed" }), false);
  assert.equal(priceRefreshInProgress({ ...run, tasks: { commit_snapshot: "success", serving: "running" } }), false);
  assert.equal(priceRefreshInProgress({ ...run, tasks: { commit_snapshot: "upstream_failed" } }), false);
  assert.equal(priceRefreshInProgress(null), false);
});
const report = {
  enabled: true, head: "current", batch: { id: "current", committed: "2026-12-18" },
  members: [
    { symbol: "AR", decision: "FAIL", version: "old" },
    { symbol: "HNG", decision: "WARNING", version: "v1" },
    { symbol: "AAPL", decision: "PASS", version: "v2" },
    { symbol: "NO_VERSION", decision: "PASS" },
    { symbol: "NOT_CONFIGURED", decision: "PASS", version: "v3" },
  ],
};

test("only approved configured symbols with a published version are selectable", () => {
  assert.deepEqual(publishedSymbols(universe, report), ["AAPL", "HNG"]);
  assert.deepEqual(publishedSymbols(universe, { ...report, members: [] }), []);
});
test("a pending run cannot replace the committed head or race a newer release", () => {
  const pending = { ...report, batch: { id: "next" } };
  assert.equal(publishedSymbols(universe, pending), undefined);
  assert.deepEqual(publishedSymbols(universe, pending, report), ["AAPL", "HNG"]);
  assert.equal(publishedSymbols(universe, pending, { ...report, head: "next" }), undefined);
  assert.equal(publishedSymbols(universe, { ...report, batch: { id: "current" } }), undefined);
});
test("distinguish legacy mode from missing catalog responses", () => {
  assert.deepEqual(publishedSymbols(universe, { enabled: false }), universe);
  assert.deepEqual(publishedSymbols(universe, { enabled: true, head: null }), universe);
  assert.equal(publishedSymbols(universe), undefined);
  assert.equal(publishedSymbols(universe, { enabled: true }), undefined);
});
