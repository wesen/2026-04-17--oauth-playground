interface Props {
  kind?: "concept" | "warn" | "tip" | "gotcha";
  title?: string;
  children: React.ReactNode;
}

// ConceptCallout is the textbook's "sidebar note" primitive. Four kinds:
// - concept: a definition or principle (blue).
// - tip:     a good practice or useful trick (green).
// - warn:    common mistake to avoid (amber).
// - gotcha:  specification-level subtlety that tripped many people (red).
export function ConceptCallout({ kind = "concept", title, children }: Props) {
  return (
    <aside className={`callout callout-${kind}`}>
      {title && <div className="callout-title">{title}</div>}
      <div className="callout-body">{children}</div>
    </aside>
  );
}
