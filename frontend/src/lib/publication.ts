type Report = {
  enabled: boolean;
  head?: string | null;
  batch?: { id: string; committed?: string | null };
  members?: { symbol: string; version?: string | null; decision: string }[];
};

// Killed workers can leave a RUNNING entry without a finish time in the same batch.
export function displayAttempts<T extends { stage: string; attempt: number; status: string }>(tasks: T[]) {
  const latest = new Map<string, number>();
  for (const { stage, attempt } of tasks) {
    latest.set(stage, Math.max(attempt, latest.get(stage) ?? 0));
  }
  return tasks.map(task => task.status === "RUNNING" && task.attempt < latest.get(task.stage)!
    ? { ...task, status: "SUPERSEDED", elapsed_seconds: null, over_budget: null }
    : task);
}

// A daily run can continue forecasting long after it has finished publishing prices.
export function priceRefreshInProgress(value: unknown): boolean {
  const run = value as { scheduler?: string; state?: string; tasks?: Record<string, string> } | null;
  return run?.scheduler === "healthy" && run.state === "running" &&
    ["pending", "scheduled", "queued", "running", "up_for_retry"].includes(run.tasks?.commit_snapshot ?? "");
}

// The latest run may still be building. Only the committed head serves quotes.
export function publishedSymbols(configured: string[] | undefined, latest?: Report, pinned?: Report) {
  if (!configured || !latest) return undefined;
  if (latest.enabled === false || latest.head === null) return configured;
  const report = latest.batch?.id === latest.head ? latest : pinned;
  if (!latest.head || !report?.enabled || report.head !== latest.head ||
      report.batch?.id !== latest.head || !report.batch.committed || !report.members) return undefined;

  const approved = new Set(report.members.filter(m =>
    m.version && (m.decision === "PASS" || m.decision === "WARNING")
  ).map(m => m.symbol));
  return configured.filter(s => approved.has(s));
}
