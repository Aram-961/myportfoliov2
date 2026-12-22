import {
  CanvasTexture,
  DataTexture,
  DataUtils,
  HalfFloatType,
  LinearFilter,
  LinearSRGBColorSpace,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  RGBAFormat,
  Scene as ThreeScene,
  ShaderMaterial,
  WebGLRenderer,
} from 'three';

// Pushes an image around like a liquid where the pointer moves over it. A small
// grid remembers how the pointer moved; the shader bends the picture by it.
//
// One renderer is shared by every project image and moves to the one being
// hovered, so the page never holds more than one WebGL context for this.

const COLS = 40;
const ROWS = 26;

const vertexShader = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

const fragmentShader = /* glsl */ `
  uniform sampler2D uImage;
  uniform sampler2D uFlow;
  varying vec2 vUv;
  void main() {
    vec2 flow = texture2D(uFlow, vUv).xy;
    vec2 at = vUv - flow * 0.14;
    vec2 split = flow * 0.015;
    vec3 color = vec3(
      texture2D(uImage, at - split).r,
      texture2D(uImage, at).g,
      texture2D(uImage, at + split).b
    );
    color += min(length(flow), 1.0) * 0.06;
    gl_FragColor = vec4(color, 1.0);
  }
`;

function createStage() {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false });
  renderer.outputColorSpace = LinearSRGBColorSpace;

  const flow = new Float32Array(COLS * ROWS * 2);
  const halves = new Uint16Array(COLS * ROWS * 4);
  const flowTexture = new DataTexture(halves, COLS, ROWS, RGBAFormat, HalfFloatType);
  flowTexture.minFilter = LinearFilter;
  flowTexture.magFilter = LinearFilter;

  const picture = document.createElement('canvas');
  const image = new CanvasTexture(picture);
  image.minFilter = LinearFilter;
  image.magFilter = LinearFilter;
  image.generateMipmaps = false;

  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    depthTest: false,
    uniforms: { uImage: { value: image }, uFlow: { value: flowTexture } },
  });
  const three = new ThreeScene();
  const plane = new Mesh(new PlaneGeometry(2, 2), material);
  plane.frustumCulled = false;
  three.add(plane);
  const camera = new OrthographicCamera();

  let frame: HTMLElement | null = null;
  let request = 0;
  let last = 0;
  let previous: { x: number; y: number } | null = null;

  function step(time: number) {
    const delta = Math.min((time - last) / 1000, 0.05);
    last = time;
    const keep = Math.exp(-3.4 * delta);
    let energy = 0;
    for (let i = 0, j = 0; i < flow.length; i += 2, j += 4) {
      flow[i] *= keep;
      flow[i + 1] *= keep;
      energy = Math.max(energy, Math.abs(flow[i]), Math.abs(flow[i + 1]));
      halves[j] = DataUtils.toHalfFloat(flow[i]);
      halves[j + 1] = DataUtils.toHalfFloat(flow[i + 1]);
    }
    flowTexture.needsUpdate = true;
    renderer.render(three, camera);

    if (energy > 0.004) {
      request = requestAnimationFrame(step);
    } else {
      // Settled: the plain image underneath is identical, so step aside
      request = 0;
      canvas.remove();
    }
  }

  return {
    /** Prepares the stage for an image. Call when the pointer enters it. */
    attach(target: HTMLElement, source: HTMLImageElement) {
      if (frame === target) return;
      cancelAnimationFrame(request);
      request = 0;
      canvas.remove();
      flow.fill(0);
      frame = target;
      previous = null;

      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.round(target.clientWidth * ratio);
      const height = Math.round(target.clientHeight * ratio);
      renderer.setSize(width, height, false);
      // The same crop as object-fit: cover; object-position: left top
      const scale = Math.max(width / source.naturalWidth, height / source.naturalHeight);
      picture.width = width;
      picture.height = height;
      const context = picture.getContext('2d');
      if (context) {
        context.imageSmoothingQuality = 'high';
        context.drawImage(source, 0, 0, source.naturalWidth * scale, source.naturalHeight * scale);
      }
      image.dispose(); // the next picture can have another size
      image.needsUpdate = true;
    },

    push(clientX: number, clientY: number) {
      if (!frame) return;
      const box = frame.getBoundingClientRect();
      const x = (clientX - box.left) / box.width;
      const y = 1 - (clientY - box.top) / box.height;
      if (previous) {
        const vx = Math.max(-0.09, Math.min(0.09, x - previous.x));
        const vy = Math.max(-0.09, Math.min(0.09, y - previous.y));
        const aspect = box.width / box.height;
        for (let row = 0; row < ROWS; row++) {
          for (let col = 0; col < COLS; col++) {
            const dx = ((col + 0.5) / COLS - x) * aspect;
            const dy = (row + 0.5) / ROWS - y;
            const weight = Math.exp(-(dx * dx + dy * dy) / 0.03);
            if (weight < 0.01) continue;
            const i = (row * COLS + col) * 2;
            flow[i] = Math.max(-1, Math.min(1, flow[i] + vx * weight * 7));
            flow[i + 1] = Math.max(-1, Math.min(1, flow[i + 1] + vy * weight * 7));
          }
        }
        if (!request) {
          last = performance.now();
          renderer.render(three, camera);
          frame.append(canvas);
          request = requestAnimationFrame(step);
        }
      }
      previous = { x, y };
    },

    leave(target: HTMLElement) {
      // The ripple finishes on its own; only stop following the pointer
      if (frame === target) previous = null;
    },

    release(target: HTMLElement) {
      if (frame !== target) return;
      cancelAnimationFrame(request);
      request = 0;
      canvas.remove();
      frame = null;
    },
  };
}

export type LiquidStage = ReturnType<typeof createStage>;

let stage: LiquidStage | null = null;
export const liquidStage = () => (stage ??= createStage());
