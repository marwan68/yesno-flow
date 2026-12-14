import { inngest } from "@/inngest/client";
import { runs, update } from "@/lib/runs";

export async function POST(req: Request) {
  const { graph, input, startId } = await req.json();
  if (!graph?.nodes?.some((n: { id: string }) => n.id === startId))
    return Response.json({ error: "Start node not found" }, { status: 400 });
  const runId = crypto.randomUUID();
  update(runId, () => {});
  try {
    await inngest.send({ name: "workflow/run", data: { runId, graph, input, startId } });
  } catch {
    return Response.json({ error: "Cannot reach Inngest. Is the dev server running?" }, { status: 502 });
  }
  return Response.json({ runId });
}

export function GET(req: Request) {
  const run = runs.get(new URL(req.url).searchParams.get("id") ?? "");
  return run ? Response.json(run) : Response.json({ error: "Run not found" }, { status: 404 });
}
