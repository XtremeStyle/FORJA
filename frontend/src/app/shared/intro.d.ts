export const INTRO_DURATION_MS: number;
export function shouldPlayIntro(options: {seen:boolean;reducedMotion:boolean;supported:boolean;visible:boolean}): boolean;
export function mountIntro(root: ParentNode): () => void;
export function synthesizeOpening(rate?: number): Float32Array;
