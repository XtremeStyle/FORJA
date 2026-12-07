export type RenderColor = readonly [number, number, number];

export interface RenderCamera {
  eye: readonly [number, number, number];
  at: readonly [number, number, number];
  fov?: number;
}

export interface RenderQueues {
  opaque: Record<string, unknown[]>;
  transparent: unknown[];
}

export interface RenderPose {
  x: number;
  y: number;
  z: number;
  face: number;
  flip: number;
  roll: number;
}

export interface RenderSurge {
  outerColor: RenderColor;
  outerRadius: number;
  innerRadius: number;
  alpha: number;
  glow: number;
  innerAlpha: number;
}

export interface RenderFrame {
  poses: RenderPose[];
  cameras: RenderCamera[];
  fog: RenderColor;
  accent: RenderColor;
  quality: number;
  surge: RenderSurge | null;
}

/** Build renderer-ready visual state without mutating simulation entities. */
export function createRenderFrame<T extends RenderPose>({
  bots,
  previous,
  current,
  alpha,
  shared,
  mode,
  viewport,
  motion,
  time,
  shake,
  arena,
  surge,
  cameraOverride = null,
  quality = 'high',
  renderScale = 1,
}: {
  bots: readonly T[];
  previous: readonly Partial<RenderPose>[];
  current: readonly Partial<RenderPose>[];
  alpha: number;
  shared: boolean;
  mode: string;
  viewport: { width: number; height: number };
  motion: boolean;
  time: number;
  shake: number;
  arena: { accent: RenderColor };
  surge: { phase: 'idle' | 'warning' | 'active' } | null;
  cameraOverride?: RenderCamera[] | null;
  quality?: string;
  renderScale?: number;
}): RenderFrame {
  const poses = bots.map((bot, index) => {
    const before = { ...bot, ...(previous[index] || {}) };
    const after = { ...bot, ...(current[index] || {}) };
    const amount = Math.max(0, Math.min(1, Number.isFinite(alpha) ? alpha : 0));
    const mix = (from: number, to: number) => from + (to - from) * amount;
    const angleDelta = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
    return {
      x: mix(before.x, after.x), y: mix(before.y, after.y), z: mix(before.z, after.z),
      face: before.face + angleDelta(before.face, after.face) * amount,
      flip: mix(before.flip, after.flip), roll: mix(before.roll, after.roll),
    };
  });

  const visualBots = bots.map((bot, index) => ({ ...bot, ...poses[index] }));
  const midpoint = [
    ((visualBots[0]?.x || 0) + (visualBots[1]?.x || 0)) / 2,
    ((visualBots[0]?.z || 0) + (visualBots[1]?.z || 0)) / 2,
  ];
  const distance = visualBots.length > 1
    ? Math.hypot(visualBots[0].x - visualBots[1].x, visualBots[0].z - visualBots[1].z)
    : 0;
  const cameraShake = motion ? Math.sin(time * 72) * shake * 0.4 : 0;
  let cameras: RenderCamera[];
  if (shared) {
    const aspect = viewport.width / Math.max(1, viewport.height);
    cameras = [{
      eye: [midpoint[0] * 0.55 + cameraShake, 7.5 + distance * 0.25, 8.7 + distance * 0.42 + midpoint[1] * 0.55],
      at: [midpoint[0] * 0.72, 0.1, midpoint[1] * 0.72],
      fov: Math.min(1.6, Math.max(0.91, 2 * Math.atan(Math.tan(0.91 / 2) * 1.45 / Math.max(0.65, aspect)))),
    }];
  } else {
    const targets = mode === 'local' ? visualBots : visualBots.slice(0, 1);
    cameras = targets.map(bot => ({
      eye: [bot.x - Math.sin(bot.face) * 5.6 + cameraShake, 4.5, bot.z - Math.cos(bot.face) * 5.6],
      at: [bot.x + Math.sin(bot.face) * 2.8, 0.4, bot.z + Math.cos(bot.face) * 2.8],
      fov: 1.08,
    }));
  }

  let surgeVisual: RenderSurge | null = null;
  if (surge && surge.phase !== 'idle') {
    const warning = surge.phase === 'warning';
    const pulse = motion ? 0.5 + 0.5 * Math.sin(time * 8) : 0.65;
    surgeVisual = {
      outerColor: warning ? [1, 0.48, 0.17] : [0.22, 0.91, 1],
      outerRadius: warning ? 12.4 : 8.8,
      innerRadius: warning ? 10.7 : 6.4,
      alpha: warning ? 0.48 + 0.34 * pulse : 0.30 + 0.42 * pulse,
      glow: warning ? 0.35 : 0.9,
      innerAlpha: (warning ? 0.35 : 0.9) * 0.72,
    };
  }

  return {
    poses,
    cameras: cameraOverride || cameras,
    fog: [0.035, 0.055, 0.075],
    accent: arena.accent,
    quality: quality === 'low' ? 0.65 : quality === 'auto' ? renderScale : 1,
    surge: surgeVisual,
  };
}

/** Renderer boundary shared by the legacy WebGL/CPU fallback and optional Three.js. */
export interface RenderAdapter extends RenderQueues {
  kind: string;
  reset(): void;
  draw(shape: string, matrix: ArrayLike<number>, color: RenderColor, glow?: number, alpha?: number): void;
  box(x: number, y: number, z: number, width: number, height: number, depth: number, color: RenderColor,
    glow?: number, rotationY?: number, alpha?: number, shape?: string): void;
  frame(cameras: RenderCamera[], fog?: RenderColor, accent?: RenderColor, quality?: number): void;
  cacheStatic?(scene: RenderQueues): void;
  metrics?(): { drawCalls: number; triangles: number } | null;
  dispose(): void;
}

const requiredMethods = ['reset', 'draw', 'box', 'frame', 'dispose'] as const;

/** Validate an injected renderer once and retain its identity and optional capabilities. */
export function adaptRenderAdapter(candidate: unknown): RenderAdapter {
  if (!candidate || typeof candidate !== 'object') throw new TypeError('RenderAdapter must be an object');
  const adapter = candidate as Record<string, unknown>;
  const missing = requiredMethods.filter(method => typeof adapter[method] !== 'function');
  if (missing.length) throw new TypeError(`RenderAdapter missing methods: ${missing.join(', ')}`);
  if (typeof adapter.kind !== 'string' || !adapter.kind) throw new TypeError('RenderAdapter kind must be a non-empty string');
  if (!adapter.opaque || typeof adapter.opaque !== 'object' || Array.isArray(adapter.opaque)) {
    throw new TypeError('RenderAdapter opaque queue must be an object');
  }
  if (!Array.isArray(adapter.transparent)) throw new TypeError('RenderAdapter transparent queue must be an array');
  for (const optional of ['cacheStatic', 'metrics']) {
    if (adapter[optional] !== undefined && typeof adapter[optional] !== 'function') {
      throw new TypeError(`RenderAdapter ${optional} must be a function when provided`);
    }
  }
  return candidate as RenderAdapter;
}
