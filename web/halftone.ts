// Inspired by Chris Coyier's Halftone Animation and Maxime Heckel's Shades of Halftone.
// Sample the lit surface once per dot, independent of the display resolution.

// Classic Perlin gradients on Stefan Gustavson's 289 point permutation.
const period = 289;
const permutation = new Uint16Array(period * 2);
const gradients = new Float32Array(period * 3);
for (let i = 0; i < period; i++) {
  permutation[i] = permutation[i + period] = ((34 * i + 1) * i) % period;
  let x = (i % 7) / 7;
  let y = (Math.floor(i / 7) % 7) / 7 - 0.5;
  const z = 0.5 - Math.abs(x) - Math.abs(y);
  if (z <= 0) {
    x -= 0.5;
    y -= y >= 0 ? 0.5 : -0.5;
  }
  const scale = 1.792842914 - 0.853734721 * (x * x + y * y + z * z);
  gradients.set([x * scale, y * scale, z * scale], i * 3);
}

function corner(index: number, x: number, y: number, z: number) {
  const i = permutation[index] * 3;
  return gradients[i] * x + gradients[i + 1] * y + gradients[i + 2] * z;
}

function fade(t: number) {
  return t * t * t * (t * (6 * t - 15) + 10);
}

function mix(a: number, b: number, t: number) {
  return a + t * (b - a);
}

function noise(x: number, y: number, z: number) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  x -= ix;
  y -= iy;
  z -= iz;
  const left = permutation[ix % period] + (iy % period);
  const right = permutation[(ix % period) + 1] + (iy % period);
  const a = permutation[left] + (iz % period);
  const b = permutation[right] + (iz % period);
  const c = permutation[left + 1] + (iz % period);
  const d = permutation[right + 1] + (iz % period);
  const u = fade(x);
  const v = fade(y);
  return (
    2.2 *
    mix(
      mix(
        mix(corner(a, x, y, z), corner(b, x - 1, y, z), u),
        mix(corner(c, x, y - 1, z), corner(d, x - 1, y - 1, z), u),
        v,
      ),
      mix(
        mix(corner(a + 1, x, y, z - 1), corner(b + 1, x - 1, y, z - 1), u),
        mix(corner(c + 1, x, y - 1, z - 1), corner(d + 1, x - 1, y - 1, z - 1), u),
        v,
      ),
      fade(z),
    )
  );
}

export type Camera = { yaw: number; pitch: number; distance: number };

const radius = 1.5;
const frequency = 1.5;
const amplitude = 0.3;
const lightX = 10 / Math.sqrt(249);
const lightY = 10 / Math.sqrt(249);
const lightZ = 7 / Math.sqrt(249);
const luminance = 0.2126 * 0.6 + 0.7152 * 0.85 + 0.0722;

function surface(time: number, { yaw, pitch, distance }: Camera) {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  // A full noise period keeps every lattice coordinate positive as the sphere turns.
  const phase = period + (time % period);

  function displacement(x: number, y: number, z: number) {
    const depth = z * cp - y * sp;
    return (
      amplitude *
      noise(
        (x * cy + depth * sy) * frequency + phase,
        (y * cp + z * sp) * frequency + phase,
        (depth * cy - x * sy) * frequency + phase,
      )
    );
  }

  return (dx: number, dy: number) => {
    // Intersect a perspective ray with the outer sphere, then find the first visible surface.
    const lengthSquared = 1 + dx * dx + dy * dy;
    const bound = 2.1;
    const discriminant = distance * distance - lengthSquared * (distance * distance - bound * bound);
    if (discriminant <= 0) return 0;
    const span = Math.sqrt(discriminant);
    const end = (distance + span) / lengthSquared;
    let depth = (distance - span) / lengthSquared;
    while (depth < end) {
      const depthFromCenter = distance - depth;
      const length = Math.sqrt((dx * dx + dy * dy) * depth * depth + depthFromCenter * depthFromCenter);
      const x0 = (dx * depth) / length;
      const y0 = (dy * depth) / length;
      const z0 = depthFromCenter / length;
      const x = radius * x0;
      const y = radius * y0;
      const z = radius * z0;
      const offset = displacement(x, y, z);
      const gap = length - radius - offset;
      if (gap > 0.001) {
        depth += Math.max(0.01, gap * 0.5);
        continue;
      }

      // Project the displacement gradient onto the tangent plane to recover the normal.
      const epsilon = 0.001;
      const gx = (displacement(x + epsilon, y, z) - offset) / epsilon;
      const gy = (displacement(x, y + epsilon, z) - offset) / epsilon;
      const gz = (displacement(x, y, z + epsilon) - offset) / epsilon;
      const radial = 1 + gx * x0 + gy * y0 + gz * z0;
      const nx = radial * x0 - gx;
      const ny = radial * y0 - gy;
      const nz = radial * z0 - gz;
      const magnitude = Math.sqrt(nx * nx + ny * ny + nz * nz);
      const diffuse = Math.max(0, (nx * lightX + ny * lightY + nz * lightZ) / magnitude);
      const view = 1 / Math.sqrt(lengthSquared);
      const hx = lightX - dx * view;
      const hy = lightY - dy * view;
      const hz = lightZ + view;
      const half = (nx * hx + ny * hy + nz * hz) / (magnitude * Math.sqrt(hx * hx + hy * hy + hz * hz));
      const specular = Math.max(0, half) ** 400;
      return luminance * (0.55 + diffuse * 0.7) + specular;
    }
    return 0;
  };
}

export function drawField(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  spacing: number,
  time: number,
  camera: Camera,
) {
  const brightness = surface(time, camera);
  const size = Math.min(height, width);
  const focalLength = size / Math.tan((75 * Math.PI) / 360);
  const columns = Math.ceil(width / (2 * spacing));
  const rows = Math.ceil(height / (2 * spacing));
  context.clearRect(0, 0, width, height);
  context.fillStyle = "currentColor";
  context.beginPath();
  for (let row = -rows; row <= rows; row++) {
    const y = height / 2 - row * spacing;
    const stagger = row % 2 === 0 ? 0 : spacing / 2;
    for (let column = -columns; column <= columns; column++) {
      const luma = brightness((column * spacing) / focalLength, (row * spacing) / focalLength);
      if (!luma) continue;
      const x = width / 2 + column * spacing + stagger;
      const r = spacing * Math.min(0.6, 0.055 + (luma * 0.7) ** 1.75);
      context.moveTo(x + r, y);
      context.arc(x, y, r, 0, Math.PI * 2);
    }
  }
  context.fill();
}
