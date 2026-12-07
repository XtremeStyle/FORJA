import type { PilotControls } from '../../src/app/arena/pilot-simulation.js';

export interface GamepadState {
  axes?: readonly number[];
  buttons?: readonly { pressed?: boolean }[];
}

export interface ExternalPilotInput extends Partial<PilotControls> {}

export interface PlayerControlRequest {
  pilot: { i: 0 | 1 };
  mode: string;
  keys: ReadonlySet<string>;
  pressed?: ReadonlySet<string>;
  gamepads?: readonly (GamepadState | null)[];
  external?: ExternalPilotInput;
}

/** Returns null when this pilot is controlled by the arena AI. */
export declare function resolvePlayerControls(request: PlayerControlRequest): PilotControls | null;
export declare const CONTROL_KEYS: readonly [Readonly<Record<string, string>>, Readonly<Record<string, string>>];
