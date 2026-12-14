import { Handle, Position, useReactFlow, type NodeProps, type Node } from "@xyflow/react";
import { Textarea } from "@/components/ui/textarea";

export type DecisionData = { prompt: string; state?: "running" | "YES" | "NO" | "failed"; order?: string };

const ring = {
  running: "border-blue-500 ring-4 ring-blue-200 animate-pulse",
  YES: "border-teal-600",
  NO: "border-orange-500",
  failed: "border-red-600 ring-4 ring-red-200",
};

export function DecisionNode({ id, data }: NodeProps<Node<DecisionData>>) {
  const { updateNodeData } = useReactFlow();
  return (
    <div className={`w-64 rounded-xl border-2 bg-white p-3 text-slate-900 shadow-sm ${data.state ? ring[data.state] : "border-slate-300"}`}>
      <Handle type="target" position={Position.Top} className="!h-3 !w-3" />
      {data.order && <p className="mb-1 text-xs font-semibold">Step {data.order}</p>}
      <Textarea className="nodrag nowheel resize-none" aria-label="Node prompt" value={data.prompt}
        onChange={(e) => updateNodeData(id, { prompt: e.target.value })} />
      <div className="mt-2 flex justify-between px-6 text-xs font-bold">
        <span className="text-teal-700">YES</span><span className="text-orange-600">NO</span>
      </div>
      <Handle type="source" id="yes" position={Position.Bottom} style={{ left: "25%" }} className="!h-3 !w-3 !bg-teal-600" />
      <Handle type="source" id="no" position={Position.Bottom} style={{ left: "75%" }} className="!h-3 !w-3 !bg-orange-500" />
    </div>
  );
}
