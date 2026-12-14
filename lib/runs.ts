import type { Run } from "./types";

// In memory: fine for local dev. Use a database or Inngest Realtime in production.
const g = globalThis as unknown as { runs?: Map<string, Run> };
export const runs = (g.runs ??= new Map<string, Run>());

export function update(id: string, fn: (run: Run) => void) {
  const run = runs.get(id) ?? { status: "queued" as const, path: [], logs: [] };
  fn(run);
  runs.set(id, run);
}
export const log = (run: Run, msg: string) =>
  run.logs.push(`${new Date().toLocaleTimeString()}  ${msg}`);
