import { memo, useEffect, useId, useRef } from "react";
import { attachField, curves, nodes } from "./fieldMotion";

// Stagger the curves and their markers across two thirds of a cycle.
// Whole frame offsets let the browser paint all of them together.
function motion(u: number) {
  const seconds = 48;
  const fps = 24;
  const frames = seconds * fps;
  const offset = Math.round(((u + 1) / 3) * frames);
  return {
    animationDuration: `${seconds}s`,
    animationTimingFunction: `steps(${frames})`,
    animationDelay: `${-offset / fps}s`,
  };
}

export const Field = memo(function Field({ paused }: { paused: boolean }) {
  const field = useRef<SVGSVGElement>(null);
  const id = useId();
  useEffect(() => {
    if (!paused) return attachField(field.current!);
  }, [paused]);

  return (
    <svg
      ref={field}
      viewBox="0 0 650 264"
      fill="none"
      className="field"
      tabIndex={0}
      aria-label="Interactive field"
      aria-description="Use the arrow keys to move. Hold Space to pull the lines."
    >
      <defs>
        <linearGradient id={id} x1="0" x2="1" y1=".65" y2=".26">
          <stop stopColor="var(--field-start)" />
          <stop offset=".37" stopColor="var(--field-blue)" />
          <stop offset=".74" stopColor="var(--field-indigo)" />
          <stop offset="1" stopColor="var(--field-end)" />
        </linearGradient>
        <radialGradient id={id + "halo"}>
          <stop stopColor="currentColor" stopOpacity=".55" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g stroke={`url(#${id})`} strokeWidth=".92">
        {curves.map(({ d, u }) => (
          <path key={u} className="filament" style={motion(u)} d={d} opacity={0.82 - 0.54 * u * u} />
        ))}
      </g>
      {nodes.map(({ x, y, u }) => (
        <g key={u} className="field-node" transform={`translate(${x} ${y})`}>
          <g className="filament" style={motion(u)}>
            <circle r="9" fill="var(--field-indigo)" opacity=".15" />
            <circle r="4.4" fill="var(--field-node)" stroke="var(--field-ring)" strokeWidth="1.6" />
          </g>
        </g>
      ))}
      <g className="field-halo" opacity="0" pointerEvents="none">
        <circle r="62" fill={`url(#${id}halo)`} />
        <circle r="14" stroke="currentColor" strokeWidth="1.5" />
        <circle r="4" fill="currentColor" stroke="var(--field-ring)" strokeWidth="1.5" />
      </g>
    </svg>
  );
});
