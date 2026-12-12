import { memo } from "react";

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
export const Field = memo(function Field() {
  return (
    <svg viewBox="0 0 650 264" fill="none" className="field" aria-hidden="true">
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
          return <path key={i} d={filament(u)} opacity={0.82 - 0.54 * u * u} />;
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
          <g key={t}>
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
