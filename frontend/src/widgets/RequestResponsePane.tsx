import type { ReactNode } from "react";

import type { TraceEntry } from "@/api/labApi";
import { TraceView } from "@/widgets/TraceView";

interface Props {
  title?: string;
  controls: ReactNode;
  result: ReactNode;
  trace?: TraceEntry[];
  notes?: string[];
  errors?: string[];
  interpretation?: ReactNode;
}

// RequestResponsePane is the stock widget chrome: a 3-column layout that
// every lab widget snaps into. Left = controls (inputs + run buttons).
// Middle = result (the semantic output). Right = interpretation (a short
// "read this first" paragraph the chapter supplies).
//
// Below the 3-column row sits the full wire-level trace, because the whole
// point of this playground is that nothing is hidden.
export function RequestResponsePane({
  title,
  controls,
  result,
  trace,
  notes,
  errors,
  interpretation,
}: Props) {
  return (
    <section className="rrp">
      {title && <h3 className="rrp-title">{title}</h3>}
      <div className="rrp-grid">
        <div className="rrp-col rrp-controls">
          <div className="rrp-col-h">Controls</div>
          {controls}
        </div>
        <div className="rrp-col rrp-result">
          <div className="rrp-col-h">Result</div>
          {errors && errors.length > 0 && (
            <ul className="rrp-errors">
              {errors.map((e, i) => (
                <li key={i}>{e}</li>
              ))}
            </ul>
          )}
          {result}
        </div>
        <div className="rrp-col rrp-interp">
          <div className="rrp-col-h">Read this</div>
          {interpretation}
          {notes && notes.length > 0 && (
            <ul className="rrp-notes">
              {notes.map((n, i) => (
                <li key={i}>{n}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
      {trace && (
        <details className="rrp-trace-details" open>
          <summary>HTTP trace ({trace.length} call{trace.length === 1 ? "" : "s"})</summary>
          <TraceView trace={trace} />
        </details>
      )}
    </section>
  );
}
