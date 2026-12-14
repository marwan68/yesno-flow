import { inngest } from "./client";
import { decide } from "@/lib/ai";
import { log, update } from "@/lib/runs";
import type { Graph } from "@/lib/types";

export const workflow = inngest.createFunction(
  { id: "run-workflow", retries: 2, triggers: { event: "workflow/run" } },
  async ({ event, step }) => {
    const { runId, graph, input, startId } = event.data as {
      runId: string; graph: Graph; input: string; startId: string;
    };
    let currentId: string | undefined = startId;

    for (let i = 0; currentId && i < 25; i++) {
      const node = graph.nodes.find((n) => n.id === currentId);
      if (!node) break;
      try {
        const answer: "YES" | "NO" = await step.run(`${i}-node-${node.id}`, async () => {
          update(runId, (r) => {
            r.status = "running";
            if (!r.path[i]) r.path[i] = { nodeId: node.id };
            log(r, `Asking: ${node.prompt}`);
          });
          try {
            const result = await decide(node.prompt, input);
            update(runId, (r) => {
              r.path[i].answer = result;
              log(r, `${result}: ${node.prompt}`);
            });
            return result;
          } catch (e) {
            update(runId, (r) => log(r, `Attempt failed: ${(e as Error).message}`));
            throw e;
          }
        });
        currentId = graph.edges.find(
          (e) => e.source === node.id && e.sourceHandle === answer.toLowerCase()
        )?.target;
      } catch {
        await step.run("mark-failed", () =>
          update(runId, (r) => { r.status = "failed"; r.failedNode = node.id; })
        );
        return;
      }
    }

    await step.run("finish", () =>
      update(runId, (r) => {
        r.status = "done";
        log(r, currentId ? "Stopped at the 25-step limit" : "Workflow finished");
      })
    );
  }
);
