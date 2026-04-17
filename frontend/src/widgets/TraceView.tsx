import type { TraceEntry } from "@/api/labApi";

interface Props {
  trace: TraceEntry[];
}

// TraceView renders the HTTP round-trips captured by the Go `httpx`
// TracingClient: one card per entry with request and response side by side.
// This is the pedagogical centerpiece — the textbook always shows the wire.
export function TraceView({ trace }: Props) {
  if (!trace || trace.length === 0) {
    return <div className="trace-empty">No HTTP trace — this endpoint did not call out.</div>;
  }
  return (
    <div className="trace-view">
      {trace.map((t, i) => (
        <TraceEntryCard key={i} entry={t} />
      ))}
    </div>
  );
}

function TraceEntryCard({ entry }: { entry: TraceEntry }) {
  const ok = entry.response_status >= 200 && entry.response_status < 300;
  return (
    <div className={`trace-card ${ok ? "ok" : "err"}`}>
      <div className="trace-card-head">
        <span className="trace-label">{entry.label}</span>
        <span className="trace-method">{entry.method}</span>
        <span className="trace-url">{entry.url}</span>
        <span className={`trace-status ${ok ? "ok" : "err"}`}>
          {entry.response_status || (entry.error ? "ERR" : "—")}
        </span>
        <span className="trace-elapsed">{entry.elapsed_ms}ms</span>
      </div>
      <div className="trace-card-body">
        <div className="trace-pane">
          <div className="trace-pane-h">Request</div>
          <HeadersTable headers={entry.request_headers} />
          {entry.request_body && (
            <pre className="trace-body">{prettyBody(entry.request_body)}</pre>
          )}
        </div>
        <div className="trace-pane">
          <div className="trace-pane-h">Response</div>
          <HeadersTable headers={entry.response_headers} />
          {entry.response_body && (
            <pre className="trace-body">{prettyBody(entry.response_body)}</pre>
          )}
          {entry.error && <div className="trace-error">{entry.error}</div>}
        </div>
      </div>
    </div>
  );
}

function HeadersTable({ headers }: { headers?: Record<string, string[]> }) {
  if (!headers) return null;
  const entries = Object.entries(headers);
  if (entries.length === 0) return null;
  return (
    <table className="header-table">
      <tbody>
        {entries.map(([k, vs]) => (
          <tr key={k}>
            <th>{k}</th>
            <td>{(vs ?? []).join(", ")}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function prettyBody(body: string): string {
  const trimmed = body.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try {
      return JSON.stringify(JSON.parse(trimmed), null, 2);
    } catch {
      /* fall through */
    }
  }
  return body;
}
