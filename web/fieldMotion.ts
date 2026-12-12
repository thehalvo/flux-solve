import { drawField, type Camera } from "./halftone";

const initial: Camera = { yaw: 0, pitch: 0, distance: 5 };

export function attachField(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d");
  if (!context) return;

  const camera = { ...initial };
  const target = { ...initial };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const listeners = new AbortController();
  const { signal } = listeners;
  const pointers = new Map<number, PointerEvent>();
  let width = 0;
  let height = 0;
  let spacing = 0;
  let visible = false;
  let paused = false;
  let frame = 0;
  let last = 0;
  let time = 0;

  function schedule() {
    if (visible && !document.hidden && !frame) {
      frame = requestAnimationFrame(render);
    }
  }

  const render = (now: number) => {
    frame = 0;
    if (!width || !height) return;
    const playing = !paused && !reduced.matches;
    const elapsed = last ? Math.min(now - last, 100) : 0;
    if (playing && last && elapsed < 1000 / 60 - 1) {
      schedule();
      return;
    }
    last = now;
    const density = Math.min(window.devicePixelRatio, 2);
    const pixelsX = Math.round(width * density);
    const pixelsY = Math.round(height * density);
    if (canvas.width !== pixelsX || canvas.height !== pixelsY) {
      canvas.width = pixelsX;
      canvas.height = pixelsY;
      context.setTransform(pixelsX / width, 0, 0, pixelsY / height, 0, 0);
    }
    if (playing) time += elapsed / 1000;
    const ease = paused ? 0 : reduced.matches ? 1 : 1 - Math.exp(-elapsed / 110);
    camera.yaw += (target.yaw - camera.yaw) * ease;
    camera.pitch += (target.pitch - camera.pitch) * ease;
    camera.distance += (target.distance - camera.distance) * ease;
    drawField(context, width, height, spacing, time, camera);
    if (playing) schedule();
  };

  function release() {
    for (const id of pointers.keys()) {
      if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    }
    pointers.clear();
  }

  function update() {
    const shown = visible && !document.hidden;
    canvas.toggleAttribute("data-running", shown && !paused && !reduced.matches);
    last = 0;
    if (paused || !shown) release();
    if (shown) schedule();
    else {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    spacing = Math.max(5, Math.round(Math.min(width, height) / 28));
    canvas.style.setProperty("--spacing", spacing + "px");
    schedule();
  }

  function rotate(yaw: number, pitch: number) {
    target.yaw += yaw;
    target.pitch = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, target.pitch + pitch));
    schedule();
  }

  function zoom(scale: number) {
    target.distance = Math.max(2.6, Math.min(10, target.distance * scale));
    schedule();
  }

  canvas.addEventListener(
    "pointerdown",
    (event) => {
      if (event.button !== 0 || pointers.size >= 2) return;
      canvas.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId, event);
    },
    { signal },
  );
  canvas.addEventListener(
    "pointermove",
    (event) => {
      const previous = pointers.get(event.pointerId);
      if (!previous) return;
      pointers.set(event.pointerId, event);
      if (pointers.size === 2) {
        const [a, b] = pointers.values();
        const other = a === event ? b : a;
        const separation = (p: PointerEvent) =>
          Math.hypot(p.clientX - other.clientX, p.clientY - other.clientY);
        const before = separation(previous);
        const after = separation(event);
        if (before && after) zoom(before / after);
      } else {
        const angle = (Math.PI * 2) / height;
        rotate((previous.clientX - event.clientX) * angle, (event.clientY - previous.clientY) * angle);
      }
    },
    { signal },
  );
  const end = (event: PointerEvent) => pointers.delete(event.pointerId);
  canvas.addEventListener("pointerup", end, { signal });
  canvas.addEventListener("pointercancel", end, { signal });
  canvas.addEventListener("lostpointercapture", end, { signal });
  window.addEventListener("blur", release, { signal });
  canvas.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1;
      zoom(Math.pow(0.95, -event.deltaY * unit * (event.ctrlKey ? 0.1 : 0.01)));
    },
    { signal, passive: false },
  );
  canvas.addEventListener(
    "keydown",
    (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const angle = Math.PI / 12;
      switch (event.key) {
        case "ArrowLeft":
          rotate(angle, 0);
          break;
        case "ArrowRight":
          rotate(-angle, 0);
          break;
        case "ArrowUp":
          rotate(0, -angle);
          break;
        case "ArrowDown":
          rotate(0, angle);
          break;
        case "+":
        case "=":
          zoom(0.9);
          break;
        case "-":
          zoom(1 / 0.9);
          break;
        case "Home":
          Object.assign(target, initial);
          schedule();
          break;
        default:
          return;
      }
      event.preventDefault();
    },
    { signal },
  );

  const size = new ResizeObserver(resize);
  size.observe(canvas);
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  });
  visibility.observe(canvas);
  const theme = new MutationObserver(schedule);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  document.addEventListener("visibilitychange", update, { signal });
  reduced.addEventListener("change", update, { signal });

  return {
    pause(value: boolean) {
      paused = value;
      update();
    },
    dispose() {
      listeners.abort();
      size.disconnect();
      visibility.disconnect();
      theme.disconnect();
      visible = false;
      update();
    },
  };
}
