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
