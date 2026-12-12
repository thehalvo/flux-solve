type Point = { x: number; y: number };

function point(t: number, u: number): Point {
  return {
    x: 335 + (212 + 41 * Math.sin(t + 1.2 * u)) * Math.cos(t) + 36 * Math.sin(2 * t + 1.35 * u) + 17 * u,
    y: 150 + 67 * Math.sin(2 * t + u * 0.97) + 22 * Math.sin(t + u * 1.32) - 32 * Math.cos(t),
  };
}

const samples = 260;
const markers = [
  [0.36, -0.4],
  [1.73, 0.61],
  [2.58, -0.26],
  [4.26, 0.5],
  [5.65, -0.77],
];
const lines = Array.from({ length: 58 }, (_, i) => (i / 57) * 2 - 1);

function geometry() {
  const points: Point[] = [];
  for (const u of lines) {
    for (let k = 0; k < samples; k++) points.push(point((k * 2 * Math.PI) / samples, u));
  }
  for (const [t, u] of markers) points.push(point(t, u));
  return points;
}

function path(points: Point[], index: number) {
  let d = "";
  for (let k = index * samples; k < (index + 1) * samples; k++) {
    const p = points[k];
    d += (d ? "L" : "M") + p.x.toFixed(1) + " " + p.y.toFixed(1);
  }
  return d + "Z";
}

const original = geometry();
export const curves = lines.map((u, i) => ({ u, d: path(original, i) }));
export const nodes = markers.map(([, u], i) => ({ u, ...original[lines.length * samples + i] }));

// Ease displacement near the edges to keep the curves in view.
function displace(position: number, offset: number, size: number) {
  const room = Math.max(1, (offset < 0 ? position : size - position) - 10);
  return position + (offset * room) / Math.sqrt(room * room + offset * offset);
}

function deform(output: Point[], focus: Point, strength: number) {
  for (let i = 0; i < original.length; i++) {
    const { x, y } = original[i];
    const dx = x - focus.x;
    const dy = y - focus.y;
    const weight = Math.max(0, 1 - (dx * dx + dy * dy) / (170 * 170));
    const pull = weight * weight * strength;
    output[i].x = displace(x, -dx * pull, 650);
    output[i].y = displace(y, -dy * pull, 264);
  }
}

export function attachField(svg: SVGSVGElement) {
  const paths = svg.querySelectorAll("path.filament");
  const dots = svg.querySelectorAll<SVGGElement>("g.field-node");
  const halo = svg.querySelector<SVGGElement>(".field-halo")!;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const listeners = new AbortController();
  const { signal } = listeners;
  const focus = { x: 325, y: 132 };
  let target = { ...focus };
  let strength = 0;
  let held = false;
  let pointer: number | undefined;
  let active = false;
  let visible = false;
  let frame = 0;
  let last = 0;
  let output: Point[] | undefined;

  function draw(points: Point[]) {
    paths.forEach((line, i) => line.setAttribute("d", points === original ? curves[i].d : path(points, i)));
    dots.forEach((dot, i) => {
      const { x, y } = points[lines.length * samples + i];
      dot.setAttribute("transform", `translate(${x} ${y})`);
    });
  }

  // Only redraw the paths while playing. CSS handles the slow drift at rest.
  function schedule() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(render);
  }

  function render(now: number) {
    frame = 0;
    const still = reduced.matches;
    const elapsed = Math.min(50, now - last);
    last = now;
    const goal = held ? 0.96 : active && !still ? 0.19 : 0;
    const ease = still ? 1 : 1 - Math.exp(-elapsed / (held ? 65 : 105));
    if (strength === 0) Object.assign(focus, target);
    focus.x += (target.x - focus.x) * ease;
    focus.y += (target.y - focus.y) * ease;
    strength += (goal - strength) * ease;
    if (Math.abs(goal - strength) < 0.001) strength = goal;
    halo.setAttribute("opacity", String(still && active ? 1 : Math.min(1, strength * 4)));
    halo.setAttribute("transform", `translate(${focus.x} ${focus.y}) scale(${0.72 + strength * 0.55})`);

    if (strength) {
      output ??= original.map((p) => ({ ...p }));
      deform(output, focus, strength);
      draw(output);
    } else draw(original);

    const moving = Math.abs(target.x - focus.x) + Math.abs(target.y - focus.y) > 0.1;
    if (moving || strength !== goal) schedule();
  }

  function reset() {
    if (pointer !== undefined && svg.hasPointerCapture(pointer)) svg.releasePointerCapture(pointer);
    pointer = undefined;
    active = held = false;
    schedule();
  }

  function aim(event: PointerEvent) {
    const matrix = svg.getScreenCTM();
    if (!matrix) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    target = { x: Math.max(0, Math.min(650, point.x)), y: Math.max(0, Math.min(264, point.y)) };
    active = true;
    schedule();
  }

  svg.addEventListener(
    "pointermove",
    (event) => {
      const hover =
        pointer === undefined && event.isPrimary && event.pointerType !== "touch" && !reduced.matches;
      if (pointer === event.pointerId || hover) aim(event);
    },
    { signal },
  );
  svg.addEventListener(
    "pointerdown",
    (event) => {
      if (pointer !== undefined || !event.isPrimary || event.button !== 0) return;
      pointer = event.pointerId;
      held = true;
      svg.setPointerCapture(pointer);
      aim(event);
    },
    { signal },
  );
  svg.addEventListener(
    "pointerup",
    (event) => {
      if (event.pointerId !== pointer) return;
      aim(event);
      reset();
    },
    { signal },
  );
  svg.addEventListener(
    "pointerleave",
    () => {
      if (pointer === undefined) reset();
    },
    { signal },
  );
  function cancel(event: PointerEvent) {
    if (event.pointerId === pointer) reset();
  }
  svg.addEventListener("pointercancel", cancel, { signal });
  svg.addEventListener("lostpointercapture", cancel, { signal });

  svg.addEventListener(
    "focus",
    () => {
      if (!svg.matches(":focus-visible")) return;
      active = true;
      schedule();
    },
    { signal },
  );

  svg.addEventListener(
    "keydown",
    (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey || pointer !== undefined) return;
      const { key } = event;
      if (key === " " || key === "Enter") held = true;
      else if (key === "ArrowLeft") target.x = Math.max(25, target.x - 22);
      else if (key === "ArrowRight") target.x = Math.min(625, target.x + 22);
      else if (key === "ArrowUp") target.y = Math.max(25, target.y - 16);
      else if (key === "ArrowDown") target.y = Math.min(239, target.y + 16);
      else return;
      event.preventDefault();
      active = true;
      schedule();
    },
    { signal },
  );
  svg.addEventListener(
    "keyup",
    (event) => {
      if ((event.key === " " || event.key === "Enter") && held && pointer === undefined) {
        held = false;
        schedule();
      }
    },
    { signal },
  );
  svg.addEventListener("blur", reset, { signal });
  window.addEventListener("blur", reset, { signal });
  reduced.addEventListener("change", reset, { signal });

  function update() {
    const running = visible && !document.hidden;
    svg.toggleAttribute("data-running", running);
    if (!running) {
      reset();
      cancelAnimationFrame(frame);
      frame = 0;
      strength = 0;
    } else if (last || active) schedule();
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  });
  observer.observe(svg);
  document.addEventListener("visibilitychange", update, { signal });

  return () => {
    listeners.abort();
    observer.disconnect();
    visible = false;
    update();
    if (last && svg.isConnected) render(performance.now());
  };
}
