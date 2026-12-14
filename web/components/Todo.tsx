import type { Maybe } from "@/lib/site";

/** Renders real content, or a clearly visible placeholder chip for missing owner data. */
export function T({ v, className }: { v: Maybe; className?: string }) {
  if (typeof v === "string") return <span className={className}>{v}</span>;
  return (
    <span className={`todo ${className ?? ""}`} title="Placeholder — to be supplied by Hair Edit">
      [{v.label}]
    </span>
  );
}
