export const INTRO_DURATION_MS: number;
export function shouldPlayIntro(options: {seen:boolean;reducedMotion:boolean;supported:boolean;visible:boolean}): boolean;
export function mountIntro(root: ParentNode, options?: { autoplay: boolean }): () => void;
export function synthesizeOpening(rate?: number): Float32Array;
