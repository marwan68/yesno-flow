"use client";
import { useEffect, useState } from "react";
import { ReactFlow, ReactFlowProvider, Background, Controls, addEdge, useNodesState, useEdgesState, type Node, type Edge } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { DecisionNode, type DecisionData } from "./decision-node";
import type { Graph, Run } from "@/lib/types";

const nodeTypes = { decision: DecisionNode };
const KEY = "yesno-flow";

const node = (id: string, prompt: string, x: number, y: number): Node<DecisionData> =>
  ({ id, type: "decision", position: { x, y }, data: { prompt } });
const edge = (source: string, target: string, h: string): Edge => ({
  id: `${source}-${h}`, source, target, sourceHandle: h, label: h.toUpperCase(),
  style: { stroke: h === "yes" ? "#0d9488" : "#f97316", strokeWidth: 2 },
});

function Flow() {
  const [nodes, setNodes, onNodesChange] = useNodesState<Node<DecisionData>>([
    node("1", "Is this a support request?", 200, 0),
    node("2", "Support: is this urgent?", 0, 220),
    node("3", "Sales: is this about pricing?", 400, 220),
  ]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([edge("1", "2", "yes"), edge("1", "3", "no")]);
  const [input, setInput] = useState("My account is locked and I can't log in.");
  const [runId, setRunId] = useState<string>();
  const [run, setRun] = useState<Run>();
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const busy = !!runId;

  const serialize = (): Graph => ({
    nodes: nodes.map((n) => ({ id: n.id, prompt: n.data.prompt })),
    edges: edges.map((e) => ({ source: e.source, target: e.target, sourceHandle: e.sourceHandle as "yes" | "no" })),
  });
  const saved = () => JSON.stringify({ nodes: nodes.map((n) => node(n.id, n.data.prompt, n.position.x, n.position.y)), edges });

  function load(text: string) {
    try {
      const g = JSON.parse(text);
      if (!Array.isArray(g.nodes) || !Array.isArray(g.edges)) throw new Error();
      setNodes(g.nodes); setEdges(g.edges); setRun(undefined); setError("");
    } catch { setError("That file is not a valid workflow."); }
  }

  useEffect(() => {
    const s = localStorage.getItem(KEY);
    if (s) load(s);
    setLoaded(true);
  }, []);
  useEffect(() => { if (loaded) localStorage.setItem(KEY, saved()); }, [nodes, edges, loaded]);

  useEffect(() => {
    if (!runId) return;
    const timer = setInterval(async () => {
      const res = await fetch(`/api/runs?id=${runId}`).catch(() => null);
      if (!res?.ok) { setError("Lost the run status. Run it again."); setRunId(undefined); return; }
      const next: Run = await res.json();
      setRun(next);
      if (next.status === "done" || next.status === "failed") setRunId(undefined);
    }, 700);
    return () => clearInterval(timer);
  }, [runId]);

  async function start(from?: string) {
    setError(""); setRun(undefined);
    const roots = nodes.filter((n) => !edges.some((e) => e.target === n.id));
    if (!from && roots.length !== 1) return setError("Connect your nodes so exactly one has no incoming edge.");
    if (nodes.some((n) => !n.data.prompt.trim())) return setError("Every node needs a prompt.");
    const res = await fetch("/api/runs", { method: "POST", body: JSON.stringify({ graph: serialize(), input, startId: from ?? roots[0].id }) });
    const body = await res.json();
    res.ok ? setRunId(body.runId) : setError(body.error);
  }

  const shownNodes = nodes.map((n) => {
    const hits = run?.path.map((p, i) => ({ ...p, i })).filter((p) => p.nodeId === n.id) ?? [];
    const last = hits.at(-1);
    const state = run?.failedNode === n.id ? "failed" as const : last ? last.answer ?? "running" as const : undefined;
    return { ...n, data: { ...n.data, state, order: hits.map((h) => h.i + 1).join(", ") } };
  });
  const shownEdges = edges.map((e) => ({
    ...e,
    animated: !!run?.path.some((p) => p.nodeId === e.source && p.answer?.toLowerCase() === e.sourceHandle),
  }));

  function download() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([saved()], { type: "application/json" }));
    a.download = "workflow.json";
    a.click();
  }

  return (
    <main className="flex h-dvh flex-col md:flex-row">
      <div className="min-h-[60vh] flex-1 bg-slate-50">
        <ReactFlow nodes={shownNodes} edges={shownEdges} nodeTypes={nodeTypes} fitView
          onNodesChange={onNodesChange} onEdgesChange={onEdgesChange}
          onConnect={(c) => setEdges((es) => addEdge(edge(c.source, c.target, c.sourceHandle!), es.filter((e) => !(e.source === c.source && e.sourceHandle === c.sourceHandle))))}>
          <Background /><Controls />
        </ReactFlow>
      </div>
      <aside className="flex w-full flex-col gap-3 overflow-y-auto border-l p-4 md:w-80">
        <h1 className="text-xl font-bold">Yes/No Flow</h1>
        <label className="text-sm font-medium" htmlFor="input">Input to evaluate</label>
        <Textarea id="input" value={input} onChange={(e) => setInput(e.target.value)} />
        <Button disabled={busy} onClick={() => start()}>{busy ? "Running…" : "Run workflow"}</Button>
        {run?.failedNode && <Button variant="destructive" onClick={() => start(run.failedNode)}>Retry from failed node</Button>}
        <Button variant="outline" onClick={() => setNodes((ns) => [...ns, node(crypto.randomUUID(), "New yes/no question?", 100 + ns.length * 30, 100 + ns.length * 30)])}>Add node</Button>
        <Button variant="outline" onClick={download}>Export JSON</Button>
        <label className="text-sm">Import JSON
          <input type="file" accept=".json" className="block w-full" onChange={async (e) => { const f = e.target.files?.[0]; if (f) load(await f.text()); e.target.value = ""; }} />
        </label>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <h2 className="font-semibold">Execution log</h2>
        <ol className="space-y-1 text-xs">
          {run ? run.logs.map((l, i) => <li key={i}>{l}</li>) : <li>Run the workflow to see each decision.</li>}
        </ol>
      </aside>
    </main>
  );
}

export default function Editor() {
  return <ReactFlowProvider><Flow /></ReactFlowProvider>;
}
