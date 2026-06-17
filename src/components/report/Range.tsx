// Generic labelled range slider used across the report (dimorphism, symmetry…).
// value is 0..100; the dot sits at that position between left and right labels.
export function Range({ value, left, right }: { value: number; left: string; right: string }) {
  return (
    <div className="q-slider">
      <div className="q-slider-track">
        <div className="q-slider-dot" style={{ left: `${Math.max(0, Math.min(100, value))}%` }} />
      </div>
      <div className="q-slider-labels">
        <span>{left}</span>
        <span>{right}</span>
      </div>
    </div>
  );
}
