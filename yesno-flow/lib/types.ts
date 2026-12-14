export type Answer = "YES" | "NO";
export type FlowNode = { id: string; prompt: string };
export type FlowEdge = { source: string; target: string; sourceHandle: "yes" | "no" };
export type Graph = { nodes: FlowNode[]; edges: FlowEdge[] };
export type Run = {
  status: "queued" | "running" | "done" | "failed";
  path: { nodeId: string; answer?: Answer }[];
  logs: string[];
  failedNode?: string;
};
