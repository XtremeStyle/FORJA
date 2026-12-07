const requiredMethods = ['reset', 'draw', 'box', 'frame', 'dispose'];
/** Validate an injected renderer once and retain its identity and optional capabilities. */
export function adaptRenderAdapter(candidate) {
    if (!candidate || typeof candidate !== 'object')
        throw new TypeError('RenderAdapter must be an object');
    const adapter = candidate;
    const missing = requiredMethods.filter(method => typeof adapter[method] !== 'function');
    if (missing.length)
        throw new TypeError(`RenderAdapter missing methods: ${missing.join(', ')}`);
    if (typeof adapter.kind !== 'string' || !adapter.kind)
        throw new TypeError('RenderAdapter kind must be a non-empty string');
    if (!adapter.opaque || typeof adapter.opaque !== 'object' || Array.isArray(adapter.opaque)) {
        throw new TypeError('RenderAdapter opaque queue must be an object');
    }
    if (!Array.isArray(adapter.transparent))
        throw new TypeError('RenderAdapter transparent queue must be an array');
    for (const optional of ['cacheStatic', 'metrics']) {
        if (adapter[optional] !== undefined && typeof adapter[optional] !== 'function') {
            throw new TypeError(`RenderAdapter ${optional} must be a function when provided`);
        }
    }
    return candidate;
}
