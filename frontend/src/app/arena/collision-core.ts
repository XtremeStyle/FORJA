export interface CollisionBot {
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  m: { scale: number; weight: number };
}

export interface CollisionNormal {
  nx: number;
  nz: number;
}

/** Resolve shared chassis overlap correction and its bounded normal impulse. */
export function resolveBotCollision<T extends CollisionBot>(a: T, b: T): CollisionNormal | null {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const distance = Math.hypot(dx, dz);
  const nx = distance > 1e-6 ? dx / distance : 1;
  const nz = distance > 1e-6 ? dz / distance : 0;
  const minimum = (a.m.scale + b.m.scale) * 1.02;
  if (distance > minimum || Math.abs(a.y - b.y) > 0.65) return null;

  const overlap = (minimum - distance) * 0.5;
  a.x -= nx * overlap;
  a.z -= nz * overlap;
  b.x += nx * overlap;
  b.z += nz * overlap;
  const closing = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
  if (closing > 0) {
    const impulse = closing * 0.65;
    a.vx -= nx * impulse / a.m.weight;
    a.vz -= nz * impulse / a.m.weight;
    b.vx += nx * impulse / b.m.weight;
    b.vz += nz * impulse / b.m.weight;
  }
  return { nx, nz };
}
