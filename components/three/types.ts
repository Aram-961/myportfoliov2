export type SceneContext = {
  canvas: HTMLCanvasElement;
  /** 'low' on phones and small devices: smaller textures and fewer pixels */
  quality: 'high' | 'low';
  /** The visitor asked for reduced motion: the scene is drawn once and doesn't move */
  still: boolean;
  /** Pixels drawn for every CSS pixel */
  ratio: number;
};

export interface Scene {
  resize(width: number, height: number, pixelRatio: number): void;
  /** Draws a frame. `delta` is the time since the previous one, in seconds. */
  frame(delta: number, elapsed: number): void;
  /** Draws everything again after the browser took the graphics card away for a while */
  restore?(): Promise<void>;
  dispose(): void;
}

/** Building a scene is a lot of work. Awaiting this in between lets the page react and draw. */
export const breathe = () => new Promise<void>((resolve) => setTimeout(resolve));

/** Moves `current` towards `target` at a rate that doesn't depend on the frame rate. */
export const approach = (current: number, target: number, speed: number, delta: number) =>
  target + (current - target) * Math.exp(-speed * delta);

export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => {
  const x = clamp(t);
  return x * x * (3 - 2 * x);
};
