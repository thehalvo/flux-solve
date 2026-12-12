import { memo, useEffect, useRef } from "react";

const point = (t: number, u: number): [number, number] => [
  335 + (212 + 41 * Math.sin(t + 1.2 * u)) * Math.cos(t) + 36 * Math.sin(2 * t + 1.35 * u) + 17 * u,
  150 + 67 * Math.sin(2 * t + u * 0.97) + 22 * Math.sin(t + u * 1.32) - 32 * Math.cos(t),
];
function filament(u: number) {
  const path: string[] = [];
  for (let k = 0; k < 260; k++) {
    const [x, y] = point((k * Math.PI) / 130, u);
    path.push((k ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1));
  }
  return path.join("") + "Z";
}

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

export const Field = memo(function Field() {
  const field = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const svg = field.current!;
    let visible = false;
    const update = () => svg.toggleAttribute("data-running", visible && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    observer.observe(svg);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  return (
    <svg ref={field} viewBox="0 0 650 264" fill="none" className="field" aria-hidden="true">
      <defs>
        <linearGradient id="flow" x1="0" x2="1" y1=".65" y2=".26">
          <stop stopColor="var(--field-start)" />
          <stop offset=".37" stopColor="var(--field-blue)" />
          <stop offset=".74" stopColor="var(--field-indigo)" />
          <stop offset="1" stopColor="var(--field-end)" />
        </linearGradient>
      </defs>
      <g stroke="url(#flow)" strokeWidth=".92">
        {Array.from({ length: 58 }, (_, i) => {
          const u = (i / 57) * 2 - 1;
          return (
            <path
              key={i}
              className="filament"
              style={motion(u)}
              d={filament(u)}
              opacity={0.82 - 0.54 * u * u}
            />
          );
        })}
      </g>
      {[
        [0.36, -0.4],
        [1.73, 0.61],
        [2.58, -0.26],
        [4.26, 0.5],
        [5.65, -0.77],
      ].map(([t, u]) => {
        const [cx, cy] = point(t, u);
        return (
          <g key={t} className="filament" style={motion(u)}>
            <circle cx={cx} cy={cy} r="9" fill="var(--field-indigo)" opacity=".15" />
            <circle
              cx={cx}
              cy={cy}
              r="4.4"
              fill="var(--field-node)"
              stroke="var(--field-ring)"
              strokeWidth="1.6"
            />
          </g>
        );
      })}
    </svg>
  );
});
