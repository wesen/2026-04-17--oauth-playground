import { useState } from "react";

interface Props {
  value: unknown;
  initiallyExpanded?: boolean;
  maxDepth?: number;
}

// JsonView renders a compact, collapsible JSON tree. Intentionally small —
// no external dep, no syntax highlighting beyond color classes, because the
// textbook values clarity over eye candy.
export function JsonView({ value, initiallyExpanded = true, maxDepth = 4 }: Props) {
  return (
    <pre className="json-view">
      <Node value={value} depth={0} initiallyExpanded={initiallyExpanded} maxDepth={maxDepth} />
    </pre>
  );
}

interface NodeProps {
  value: unknown;
  depth: number;
  initiallyExpanded: boolean;
  maxDepth: number;
}

function Node({ value, depth, initiallyExpanded, maxDepth }: NodeProps) {
  if (value === null) return <span className="json-null">null</span>;
  if (value === undefined) return <span className="json-null">undefined</span>;
  const t = typeof value;
  if (t === "string") return <span className="json-string">"{(value as string).replace(/\"/g, '\\"')}"</span>;
  if (t === "number" || t === "bigint") return <span className="json-number">{String(value)}</span>;
  if (t === "boolean") return <span className="json-bool">{String(value)}</span>;
  if (Array.isArray(value)) {
    return <Collapsible open={initiallyExpanded && depth < maxDepth} label={`Array(${value.length})`}>
      <ArrayChildren value={value} depth={depth} initiallyExpanded={initiallyExpanded} maxDepth={maxDepth} />
    </Collapsible>;
  }
  if (t === "object") {
    const entries = Object.entries(value as Record<string, unknown>);
    return <Collapsible open={initiallyExpanded && depth < maxDepth} label={`Object{${entries.length}}`}>
      <ObjectChildren entries={entries} depth={depth} initiallyExpanded={initiallyExpanded} maxDepth={maxDepth} />
    </Collapsible>;
  }
  return <span>{String(value)}</span>;
}

function ArrayChildren({ value, depth, initiallyExpanded, maxDepth }: { value: unknown[]; depth: number; initiallyExpanded: boolean; maxDepth: number }) {
  return <>
    {"["}
    {value.map((v, i) => (
      <div key={i} style={{ paddingLeft: 14 }}>
        <span className="json-key">{i}: </span>
        <Node value={v} depth={depth + 1} initiallyExpanded={initiallyExpanded} maxDepth={maxDepth} />
      </div>
    ))}
    {"]"}
  </>;
}

function ObjectChildren({ entries, depth, initiallyExpanded, maxDepth }: { entries: [string, unknown][]; depth: number; initiallyExpanded: boolean; maxDepth: number }) {
  return <>
    {"{"}
    {entries.map(([k, v]) => (
      <div key={k} style={{ paddingLeft: 14 }}>
        <span className="json-key">{k}: </span>
        <Node value={v} depth={depth + 1} initiallyExpanded={initiallyExpanded} maxDepth={maxDepth} />
      </div>
    ))}
    {"}"}
  </>;
}

function Collapsible({ open, label, children }: { open: boolean; label: string; children: React.ReactNode }) {
  const [expanded, setExpanded] = useState(open);
  return (
    <span>
      <button
        className="json-toggle"
        onClick={() => setExpanded(!expanded)}
        title={expanded ? "collapse" : "expand"}
      >
        {expanded ? "▾" : "▸"} <span className="json-meta">{label}</span>
      </button>
      {expanded && <div>{children}</div>}
    </span>
  );
}
