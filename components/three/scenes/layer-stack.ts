import {
  CanvasTexture,
  ExtrudeGeometry,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  LinearSRGBColorSpace,
  Matrix4,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  Scene as ThreeScene,
  ShaderMaterial,
  Shape,
  Vector2,
  WebGLRenderer,
} from 'three';

import { approach, breathe, clamp, mix, smooth, type Scene, type SceneContext } from '../types';
import {
  RING,
  SHEET,
  boxes,
  drawComponents,
  drawContent,
  drawCursor,
  drawGrid,
  drawInteraction,
  drawLabel,
  drawLayout,
  drawPhotos,
  drawRing,
  layerNames,
  type Fonts,
  type LayerContent,
  type LoadedImage,
} from './layer-art';

/** What the page around the scene controls. Values ease towards these. */
export type LayerTargets = {
  /** 0 = sheets pressed together, 1 = pulled apart */
  spread: number;
  /** 0 = seen from above at an angle, 1 = facing the viewer */
  turn: number;
  /** 0 = working drawing, 1 = finished page */
  finish: number;
  /** How many sheets are in place, 0 to 5 */
  build: number;
};

export interface LayerStackScene extends Scene {
  targets: LayerTargets;
  /** Redraws the sheets with other text or images */
  setContent(content: LayerContent): void;
  /** Pointer position in the window, or null when it leaves */
  setPointer(point: { x: number; y: number } | null): void;
}

const COUNT = layerNames.length;
const WIDTH = 4.8;
const UNIT = WIDTH / SHEET.width;
const HEIGHT = SHEET.height * UNIT;
const MARGIN = 20 * UNIT;
const RADIUS = 44 * UNIT;
const THICKNESS = 0.044;
const TILT = -0.96;
const SPIN = 0.68;
const DISTANCE = 26;
const FIELD_OF_VIEW = 18;

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec2 vPos;
  varying float vDepth;
  varying vec3 vNormalV;
  varying vec3 vToEye;
  void main() {
    vUv = uv;
    vPos = position.xy;
    vDepth = position.z;
    vNormalV = normalMatrix * normal;
    vec4 eye = modelViewMatrix * vec4(position, 1.0);
    vToEye = -eye.xyz;
    gl_Position = projectionMatrix * eye;
  }
`;

const printShader = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uAlpha;
  varying vec2 vUv;
  void main() {
    gl_FragColor = texture2D(uMap, vUv) * uAlpha;
  }
`;

// Smoked acrylic: mostly see-through, catching light near the pointer.
const faceShader = /* glsl */ `
  uniform float uAlpha;
  uniform float uFill;
  uniform float uGlow;
  uniform vec2 uLight;
  uniform vec2 uHalf;
  uniform float uRadius;
  varying vec2 vPos;
  varying vec3 vNormalV;
  varying vec3 vToEye;
  const vec3 lime = vec3(0.784, 0.961, 0.376);
  void main() {
    float fresnel = pow(1.0 - abs(dot(normalize(vNormalV), normalize(vToEye))), 2.0);
    float pool = exp(-dot(vPos - uLight, vPos - uLight) * 0.45);
    vec3 color = mix(vec3(0.05, 0.05, 0.062), vec3(0.13, 0.14, 0.13), fresnel);
    color += lime * pool * (0.05 + 0.09 * uGlow);
    float alpha = uFill;

    vec2 q = abs(vPos) - uHalf + uRadius;
    float edge = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRadius;
    float rim = 1.0 - smoothstep(0.0, fwidth(edge) * 1.6, abs(edge + 0.012));
    float rimAlpha = rim * (0.28 + 0.5 * max(pool, uGlow));
    color = mix(color, mix(vec3(0.93), lime, 0.45 + 0.55 * uGlow), rimAlpha);
    alpha = max(alpha, rimAlpha);

    alpha *= uAlpha;
    gl_FragColor = vec4(color * alpha, alpha);
  }
`;

// The cut edge carries the light, the way edge-lit acrylic signs do.
const edgeShader = /* glsl */ `
  uniform float uAlpha;
  uniform float uGlow;
  uniform vec2 uLight;
  varying vec2 vPos;
  varying float vDepth;
  const vec3 lime = vec3(0.784, 0.961, 0.376);
  void main() {
    float pool = exp(-dot(vPos - uLight, vPos - uLight) * 0.3);
    float alpha = uAlpha * (0.26 + 0.74 * max(pool, uGlow));
    alpha *= smoothstep(0.0, 1.5, (vDepth + ${THICKNESS.toFixed(4)}) / fwidth(vDepth));
    gl_FragColor = vec4(lime * alpha, alpha);
  }
`;

const shared = { transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false } as const;

function roundedSheet() {
  const w = WIDTH / 2 - MARGIN;
  const h = HEIGHT / 2 - MARGIN;
  const shape = new Shape();
  shape.moveTo(-w + RADIUS, -h);
  shape.lineTo(w - RADIUS, -h);
  shape.absarc(w - RADIUS, -h + RADIUS, RADIUS, -Math.PI / 2, 0, false);
  shape.lineTo(w, h - RADIUS);
  shape.absarc(w - RADIUS, h - RADIUS, RADIUS, 0, Math.PI / 2, false);
  shape.lineTo(-w + RADIUS, h);
  shape.absarc(-w + RADIUS, h - RADIUS, RADIUS, Math.PI / 2, Math.PI, false);
  shape.lineTo(-w, -h + RADIUS);
  shape.absarc(-w + RADIUS, -h + RADIUS, RADIUS, Math.PI, Math.PI * 1.5, false);
  const geometry = new ExtrudeGeometry(shape, { depth: THICKNESS, bevelEnabled: false, curveSegments: 10 });
  geometry.translate(0, 0, -THICKNESS);
  return { geometry, half: new Vector2(w, h) };
}

function readFonts(): Fonts {
  const style = getComputedStyle(document.documentElement);
  const read = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;
  return {
    sans: read('--font-sans', 'system-ui, sans-serif'),
    serif: read('--font-serif', 'Georgia, serif'),
    mono: read('--font-mono', 'ui-monospace, monospace'),
  };
}

function loadImage(path: string): Promise<LoadedImage> {
  const open = (src: string) =>
    new Promise<LoadedImage>((resolve) => {
      const image = new Image();
      image.decoding = 'async';
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
      image.src = src;
    });
  return open(`/_next/image?url=${encodeURIComponent(path)}&w=640&q=75`).then((image) => image ?? open(path));
}

// Positions on the sheet, in drawing units, to scene units
const toScene = (x: number, y: number) => ({ x: (x - SHEET.width / 2) * UNIT, y: (SHEET.height / 2 - y) * UNIT });

// Where the cursor goes when nobody is pointing at the scene
const tour = [
  { x: 1140, y: 940, hold: 0.5 },
  { x: 232, y: 826, hold: 1.3, click: true },
  { x: 770, y: 118, hold: 0.7 },
  { x: 1260, y: 470, hold: 0.9 },
  { x: 1130, y: 770, hold: 0.5 },
];
const TRAVEL = 1.15;

export async function createLayerStack(
  { canvas, quality, still }: SceneContext,
  initialContent: LayerContent,
  initial: LayerTargets
): Promise<LayerStackScene> {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = LinearSRGBColorSpace; // colours are written as they appear in the CSS
  renderer.setClearColor(0x000000, 0);

  const three = new ThreeScene();
  const camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 1, 60);
  camera.position.z = DISTANCE;
  const tilt = new Group();
  const spin = new Group();
  tilt.add(spin);
  three.add(tilt);

  const disposables: { dispose(): void }[] = [];
  const textures: CanvasTexture[] = [];
  const keep = <T extends { dispose(): void }>(item: T) => {
    disposables.push(item);
    return item;
  };

  const detail = quality === 'high' ? 1 : 0.625;
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  /** A canvas texture that can be redrawn in drawing units. */
  function print(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void, sharpness = detail) {
    const surface = document.createElement('canvas');
    surface.width = Math.round(width * sharpness);
    surface.height = Math.round(height * sharpness);
    const texture = keep(new CanvasTexture(surface));
    textures.push(texture);
    texture.premultiplyAlpha = true;
    texture.anisotropy = anisotropy;
    texture.minFilter = LinearMipmapLinearFilter;
    texture.magFilter = LinearFilter;
    const redraw = () => {
      const c = surface.getContext('2d');
      if (!c) return;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, surface.width, surface.height);
      c.setTransform(sharpness, 0, 0, sharpness, 0, 0);
      draw(c);
      texture.needsUpdate = true;
    };
    redraw();
    const material = keep(
      new ShaderMaterial({
        ...shared,
        vertexShader,
        fragmentShader: printShader,
        uniforms: { uMap: { value: texture }, uAlpha: { value: 1 } },
      })
    );
    const geometry = keep(new PlaneGeometry(width * UNIT, height * UNIT));
    return { mesh: new Mesh(geometry, material), material, redraw };
  }

  const fonts = readFonts();
  await Promise.all(
    [`600 100px ${fonts.sans}`, `italic 400 100px ${fonts.serif}`, `500 30px ${fonts.mono}`].map((font) =>
      document.fonts.load(font).catch(() => [])
    )
  );

  let content = initialContent;
  let images: LoadedImage[] = [];
  const painters = [
    (c: CanvasRenderingContext2D) => drawGrid(c, fonts),
    (c: CanvasRenderingContext2D) => drawLayout(c, fonts),
    (c: CanvasRenderingContext2D) => drawContent(c, fonts, content, images),
    (c: CanvasRenderingContext2D) => drawComponents(c, fonts, content),
    (c: CanvasRenderingContext2D) => drawInteraction(c, fonts),
  ];

  const sheet = roundedSheet();
  keep(sheet.geometry);
  const light = new Vector2(-1.4, -1);

  await breathe();

  const addLayer = (draw: (c: CanvasRenderingContext2D) => void, i: number) => {
    const group = new Group();
    const uniforms = { uAlpha: { value: 1 }, uGlow: { value: 0 }, uLight: { value: light } };
    const face = keep(
      new ShaderMaterial({
        ...shared,
        vertexShader,
        fragmentShader: faceShader,
        uniforms: {
          ...uniforms,
          uFill: { value: 0.5 },
          uHalf: { value: sheet.half },
          uRadius: { value: RADIUS },
        },
      })
    );
    const edge = keep(new ShaderMaterial({ ...shared, vertexShader, fragmentShader: edgeShader, uniforms }));
    const slab = new Mesh(sheet.geometry, [face, edge]);
    slab.renderOrder = i * 10;

    const art = print(SHEET.width, SHEET.height, draw);
    art.mesh.position.z = 0.002;
    art.mesh.renderOrder = i * 10 + 1;

    const name = print(420, 64, (c) => drawLabel(c, i, fonts), 1);
    const corner = toScene(52, SHEET.height - 72);
    name.mesh.position.set(corner.x + 210 * UNIT, corner.y, 0.003);
    name.mesh.renderOrder = i * 10 + 3;

    group.add(slab, art.mesh, name.mesh);
    spin.add(group);
    return { group, face, uniforms, art, name, glow: 0 };
  };
  const layers: ReturnType<typeof addLayer>[] = [];
  for (const [i, draw] of Array.from(painters.entries())) {
    layers.push(addLayer(draw, i));
    await breathe();
  }

  const photos = print(SHEET.width, SHEET.height, (c) => drawPhotos(c, images));
  photos.mesh.position.z = 0.0025;
  photos.mesh.renderOrder = 22;
  layers[2].group.add(photos.mesh);

  const ring = print(RING.w, RING.h, drawRing, 1);
  const ringAt = toScene(RING.x + RING.w / 2, RING.y + RING.h / 2);
  ring.mesh.position.set(ringAt.x, ringAt.y, 0.004);
  ring.mesh.renderOrder = 45;
  const cursor = print(96, 96, drawCursor, 2);
  cursor.mesh.renderOrder = 46;
  layers[4].group.add(ring.mesh, cursor.mesh);

  let disposed = false;
  let imageKey = '';
  function showImages() {
    const paths = content.images.slice(0, 3);
    const key = paths.join('|');
    if (key === imageKey) return;
    imageKey = key;
    Promise.all(paths.map(loadImage)).then((loaded) => {
      if (disposed || key !== imageKey) return;
      images = loaded;
      layers[2].art.redraw();
      photos.redraw();
      if (still) scene.frame(0, 0);
    });
  }

  const targets = { ...initial };
  const now = { ...initial };
  const fit = { iso: 1, facing: 1, gap: 1 };
  const pointer = { x: 0, y: 0, inside: false, idle: Infinity };
  const look = { x: 0, y: 0 };
  const spot = { ...toScene(tour[0].x, tour[0].y) };
  const ripple = { age: Infinity };
  let overButton = 0;
  let tourTime = 0;

  const raycaster = new Raycaster();
  const inverse = new Matrix4();
  const ndc = new Vector2();

  /** The pointer's position on a sheet, in scene units. */
  function pointOn(index: number) {
    const { group } = layers[index];
    inverse.copy(group.matrixWorld).invert();
    const ray = raycaster.ray.clone().applyMatrix4(inverse);
    const t = -ray.origin.z / ray.direction.z;
    return { x: ray.origin.x + ray.direction.x * t, y: ray.origin.y + ray.direction.y * t };
  }
  const onSheet = (p: { x: number; y: number }) => Math.abs(p.x) < sheet.half.x && Math.abs(p.y) < sheet.half.y;

  function guide(delta: number) {
    const total = tour.reduce((sum, stop) => sum + stop.hold + TRAVEL, 0);
    const before = tourTime;
    tourTime = (tourTime + delta) % total;
    let start = 0;
    for (let i = 0; i < tour.length; i++) {
      const stop = tour[i];
      const next = tour[(i + 1) % tour.length];
      const clickAt = start + 0.25;
      if (stop.click && before < clickAt && tourTime >= clickAt) ripple.age = 0;
      if (tourTime < start + stop.hold) return toScene(stop.x, stop.y);
      if (tourTime < start + stop.hold + TRAVEL) {
        const t = smooth((tourTime - start - stop.hold) / TRAVEL);
        return toScene(mix(stop.x, next.x, t), mix(stop.y, next.y, t) - Math.sin(t * Math.PI) * 60);
      }
      start += stop.hold + TRAVEL;
    }
    return toScene(tour[0].x, tour[0].y);
  }

  function place(elapsed: number) {
    const gap = Math.max(0.004, fit.gap * now.spread);
    const turn = smooth(now.turn);
    tilt.rotation.x = mix(TILT, 0, turn) - look.y * mix(0.07, 0.16, turn);
    spin.rotation.z = mix(SPIN, 0, turn) + look.x * mix(0.1, 0, turn);
    tilt.rotation.y = look.x * mix(0.03, 0.22, turn);
    tilt.scale.setScalar(mix(fit.iso, fit.facing, turn));

    layers.forEach((layer, i) => {
      const arrived = smooth(clamp(now.build - i));
      const drift = still ? 0 : Math.sin(elapsed * 0.7 + i * 0.95) * 0.03 * now.spread;
      const lift = (1 - arrived) * 1.7;
      layer.group.position.z = (i - (COUNT - 1) / 2) * gap + drift + lift + layer.glow * 0.1 * now.spread;
      layer.group.visible = arrived > 0.001;

      // Grid and wireframe are scaffolding: they leave the finished page
      const scaffold = i < 2 || i === 4 ? 1 - now.finish : 1;
      const slab = i === 0 ? 1 : 1 - now.finish;
      layer.uniforms.uAlpha.value = arrived * slab;
      layer.uniforms.uGlow.value = layer.glow;
      layer.face.uniforms.uFill.value = i === 0 ? mix(0.6, 1, now.finish) : 0.6;
      layer.art.material.uniforms.uAlpha.value = arrived * scaffold;
      layer.name.material.uniforms.uAlpha.value =
        arrived * smooth(now.spread * 1.6 - 0.5) * (1 - now.finish) * (0.72 + 0.28 * layer.glow);
    });
    photos.material.uniforms.uAlpha.value = smooth(now.finish) * smooth(clamp(now.build - 2));

    cursor.mesh.position.set(spot.x + (48 - 20) * UNIT, spot.y - (48 - 16) * UNIT, 0.012);
    const pressed = ripple.age < 0.3 ? Math.sin((ripple.age / 0.3) * Math.PI) : 0;
    cursor.mesh.scale.setScalar(1 - pressed * 0.16);
    const wave = clamp(ripple.age / 0.7);
    const spreading = wave > 0 && wave < 1;
    ring.mesh.scale.set(spreading ? 1 + wave * 0.16 : 1, spreading ? 1 + wave * 0.42 : 1, 1);
    ring.material.uniforms.uAlpha.value =
      smooth(clamp(now.build - 4)) * (spreading ? 1 - wave : mix(1 - now.finish, 1, overButton));
    cursor.material.uniforms.uAlpha.value = smooth(clamp(now.build - 4));
  }

  const scene: LayerStackScene = {
    targets,

    setContent(next) {
      if (JSON.stringify(next) === JSON.stringify(content)) return;
      content = next;
      layers[2].art.redraw();
      layers[3].art.redraw();
      showImages();
      if (still) scene.frame(0, 0);
    },

    setPointer(point) {
      if (!point) {
        pointer.inside = false;
        return;
      }
      const rect = canvas.getBoundingClientRect();
      pointer.x = ((point.x - rect.left) / rect.width) * 2 - 1;
      pointer.y = -(((point.y - rect.top) / rect.height) * 2 - 1);
      pointer.inside = true;
      pointer.idle = 0;
    },

    resize(width, height, pixelRatio) {
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();

      const viewHeight = 2 * DISTANCE * Math.tan((FIELD_OF_VIEW * Math.PI) / 360);
      const viewWidth = viewHeight * camera.aspect;
      const across = WIDTH * Math.cos(SPIN) + HEIGHT * Math.sin(SPIN);
      const deep = (WIDTH * Math.sin(SPIN) + HEIGHT * Math.cos(SPIN)) * Math.cos(TILT);
      const rise = (COUNT - 1) * Math.sin(-TILT);
      const tightest = 0.36;
      fit.iso = Math.min((viewWidth * 0.95) / across, (viewHeight * 0.88) / (deep + rise * tightest));
      fit.gap = clamp(((viewHeight * 0.88) / fit.iso - deep) / rise, tightest, 1.05);
      fit.facing = Math.min((viewWidth * 0.92) / WIDTH, (viewHeight * 0.86) / HEIGHT);
      // Setting the size clears the canvas, so draw again right away
      scene.frame(0, 0);
    },

    frame(delta, elapsed) {
      now.spread = approach(now.spread, targets.spread, 3.4, delta);
      now.turn = approach(now.turn, targets.turn, 3, delta);
      now.finish = approach(now.finish, targets.finish, 4.5, delta);
      now.build = approach(now.build, targets.build, 4.2, delta);

      pointer.idle += delta;
      ripple.age += delta;
      const active = pointer.inside && pointer.idle < 4;
      look.x = approach(look.x, pointer.inside ? clamp(pointer.x, -1.6, 1.6) : 0, 3, delta);
      look.y = approach(look.y, pointer.inside ? clamp(pointer.y, -1.6, 1.6) : 0, 3, delta);

      let hovered = -1;
      let goal: { x: number; y: number } | null = null;
      if (active) {
        ndc.set(pointer.x, pointer.y);
        raycaster.setFromCamera(ndc, camera);
        for (let i = COUNT - 1; i >= 0 && hovered < 0; i--) if (onSheet(pointOn(i))) hovered = i;
        const p = pointOn(COUNT - 1);
        if (onSheet(p)) goal = p;
      }
      if (!still) {
        goal ??= guide(delta);
        spot.x = approach(spot.x, goal.x, active ? 14 : 10, delta);
        spot.y = approach(spot.y, goal.y, active ? 14 : 10, delta);
      }
      light.x = approach(light.x, spot.x, 5, delta);
      light.y = approach(light.y, spot.y, 5, delta);

      const b = boxes.primary;
      const topLeft = toScene(b.x, b.y);
      const bottomRight = toScene(b.x + b.w, b.y + b.h);
      const inButton =
        spot.x > topLeft.x && spot.x < bottomRight.x && spot.y < topLeft.y && spot.y > bottomRight.y ? 1 : 0;
      overButton = approach(overButton, inButton, 10, delta);

      layers.forEach((layer, i) => {
        layer.glow = approach(layer.glow, i === hovered && now.spread > 0.4 ? 1 : 0, 7, delta);
      });

      place(elapsed);
      renderer.render(three, camera);
    },

    dispose() {
      disposed = true;
      disposables.forEach((item) => item.dispose());
      renderer.dispose();
    },
  };

  // Sends everything to the graphics card piece by piece, so the first frame is a light one
  for (const texture of textures) {
    renderer.initTexture(texture);
    await breathe();
  }
  await renderer.compileAsync(three, camera);

  showImages();
  place(0);
  return scene;
}
