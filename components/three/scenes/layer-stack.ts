import {
  Box2,
  CanvasTexture,
  DataTexture,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  LinearSRGBColorSpace,
  Matrix4,
  Mesh,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  Scene as ThreeScene,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
} from 'three';

import { approach, breathe, clamp, mix, smooth, type Scene, type SceneContext } from '../types';
import { designs } from './designs';
import { SHEET, newCanvas, type Ctx, type Design, type Fonts, type LayerContent, type Picture } from './designs/kit';
import { LABEL, drawCursor, drawLabels, layerNames } from './designs/sheets';
import { PAGE, sizeOf, type Pixels } from './easel';
import { createPainter } from './painter';
import { BEATS, createServers, type Pace } from './servers';
import { HEIGHT, RADIUS, UNIT, WIDTH, createPlate, createSheetMaterials, half, inks, see, type Inks } from './sheet';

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
  /** How busy the servers are, 0 to 1 */
  work: number;
};

export type Spot = 'button' | 'menu' | 'away';

export interface LayerStackScene extends Scene {
  canvas: HTMLCanvasElement;
  targets: LayerTargets;
  /** Runs before every frame */
  onFrame: ((delta: number) => void) | null;
  /** Redraws the sheets with other text or images */
  setContent(content: LayerContent): void;
  /** Pointer position in the window, or null when it leaves */
  setPointer(point: { x: number; y: number } | null): void;
  /** Sends the scene's own cursor somewhere. While the visitor's pointer moves over the page it follows that instead. */
  aim(spot: Spot): void;
  /** Clicks where the cursor is. The click runs across the page and down to the servers. */
  press(): void;
  /** Sends the next design up, sheet by sheet. False while that's still being drawn. */
  change(): boolean;
}

export type LayerOptions = {
  initial: LayerTargets;
  /** Goes through all designs. Otherwise the page keeps the site's own look. */
  changing: boolean;
};

const COUNT = layerNames.length;
const TOP = COUNT - 1;
const TILT = -0.96;
const SPIN = 0.68;
const DISTANCE = 26;
const FIELD_OF_VIEW = 18;
const VIEW_HEIGHT = 2 * DISTANCE * Math.tan((FIELD_OF_VIEW * Math.PI) / 360);
/** Room for the machines below the lowest sheet */
const BASEMENT = 1.2;
/** Bytes sent to the graphics card per frame. A whole sheet at once would make a frame late. */
const PARCEL = 700_000;
/** When a design goes up: seconds until the first sheet changes, between two sheets, and for a whole sheet */
const LEAD = 0.75;
const STAGGER = 0.3;
const SWEEP = 1.05;

const printVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const cursorShader = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uAlpha;
  varying vec2 vUv;
  void main() {
    gl_FragColor = texture2D(uMap, vUv) * uAlpha;
  }
`;

const labelShader = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uRow;
  uniform float uRows;
  uniform vec3 uAccent;
  uniform vec3 uInk;
  uniform vec4 uTag;
  uniform float uAlpha;
  varying vec2 vUv;
  void main() {
    vec4 map = texture2D(uMap, vec2(vUv.x, 1.0 - (uRow + 1.0 - vUv.y) / uRows));
    float letters = max(map.r, map.g);
    float tag = map.b * uTag.a * (1.0 - letters);
    gl_FragColor = vec4(uAccent * map.r + uInk * map.g + uTag.rgb * tag, letters + tag) * uAlpha;
  }
`;

// Lights up around the main button, whatever shape that has
const ringShader = /* glsl */ `
  uniform vec2 uSize;
  uniform vec2 uBox;
  uniform float uCorner;
  uniform vec3 uLight;
  uniform float uAlpha;
  varying vec2 vUv;
  void main() {
    vec2 q = abs((vUv - 0.5) * uSize) - uBox + uCorner;
    float edge = abs(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uCorner);
    float alpha = (1.0 - smoothstep(0.008, 0.008 + fwidth(edge) * 1.5, edge)) + 0.5 * exp(-edge * 34.0);
    gl_FragColor = vec4(uLight, 1.0) * min(alpha, 1.0) * uAlpha;
  }
`;

const haloShader = /* glsl */ `
  uniform vec3 uLight;
  uniform float uAlpha;
  varying vec2 vUv;
  void main() {
    float d = length(vUv - 0.5) * 2.0;
    float alpha = pow(max(0.0, 1.0 - d), 2.2) * uAlpha;
    // A little noise, so the soft edge has no visible steps
    alpha += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0 * step(d, 0.98);
    gl_FragColor = vec4(uLight * alpha, alpha);
  }
`;

function readFonts(): Fonts {
  const style = getComputedStyle(document.documentElement);
  const read = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;
  return {
    sans: read('--font-sans', 'system-ui, sans-serif'),
    serif: read('--font-serif', 'Georgia, serif'),
    mono: read('--font-mono', 'ui-monospace, monospace'),
  };
}

async function loadImage(path: string, width: number): Promise<Picture> {
  try {
    // Without the header Next.js sends the original format, which is several times larger
    const response = await fetch(`/_next/image?url=${encodeURIComponent(path)}&w=${width}&q=75`, { headers: { Accept: 'image/webp,*/*' } });
    if (response.ok) return await createImageBitmap(await response.blob());
  } catch {
    // Not a picture the browser can decode on the side
  }
  const image = new Image();
  image.crossOrigin = 'anonymous'; // some designs read the pixels, which the browser refuses otherwise
  image.src = path;
  return image
    .decode()
    .then(() => createImageBitmap(image))
    .catch(() => null);
}

// Positions on the sheet, in drawing units, to scene units
const toScene = (x: number, y: number) => ({ x: (x - SHEET.width / 2) * UNIT, y: (SHEET.height / 2 - y) * UNIT });

/** Middle, half size and corners of the main button, in scene units */
function buttonOf({ boxes: { primary } }: Design) {
  const { x, y } = toScene(primary.x + primary.w / 2, primary.y + primary.h / 2);
  return [x, y, (primary.w / 2) * UNIT, (primary.h / 2) * UNIT, (primary.radius ?? 0) * UNIT];
}

function spotIn({ boxes: { primary, nav } }: Design, spot: Spot) {
  if (spot === 'button') return toScene(primary.x + primary.w * 0.62, primary.y + Math.min(primary.h * 0.62, 70));
  if (spot === 'menu') return toScene(nav.x + nav.w * 0.46, nav.y + nav.h * 0.62);
  return toScene(1130, 900);
}

/** A design on the graphics card, or on its way there */
type Print = { index: number; design: Design; colors: Inks; button: number[]; sheets: DataTexture[]; page: DataTexture };

const everySheet = [PAGE, ...layerNames.keys()];

export async function createLayerStack(
  { canvas, quality, still, ratio }: SceneContext,
  initialContent: LayerContent,
  { initial, changing }: LayerOptions
): Promise<LayerStackScene> {
  // The right size from the start, because changing it holds up the page
  canvas.width = Math.floor(canvas.clientWidth * ratio) || 1;
  canvas.height = Math.floor(canvas.clientHeight * ratio) || 1;
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = LinearSRGBColorSpace; // colours are written as they appear in the CSS
  renderer.setClearColor(0x000000, 0);
  await breathe();

  const three = new ThreeScene();
  const camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 1, 60);
  camera.position.z = DISTANCE;
  const tilt = new Group();
  const spin = new Group();
  tilt.add(spin);
  three.add(tilt);

  const disposables: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(item: T) => {
    disposables.push(item);
    return item;
  };

  // ——— Drawing ———

  // As sharp as the finished page is shown and not more: fewer pixels to draw, to send and to keep
  const facing = (Math.min(canvas.clientWidth * 0.9, canvas.clientHeight * 0.86 * (WIDTH / HEIGHT)) || 640) * ratio;
  const detail = clamp((facing * (ratio > 1.4 ? 1.15 : 1.45)) / SHEET.width, 0.45, quality === 'high' ? 1 : 0.7);
  const anisotropy = Math.min(quality === 'high' ? 8 : 4, renderer.capabilities.getMaxAnisotropy());

  // The working drawings are only ever seen at an angle
  const scaleOf = (sheet: number) => (sheet === PAGE ? 0.125 : sheet === 2 || sheet === 3 ? detail : detail * 0.75);

  /** Room for a sheet on the graphics card. The pixels come later. */
  function newTexture(sheet: number) {
    const { width, height } = sizeOf(scaleOf(sheet));
    const texture = keep(new DataTexture(null, width, height));
    const sharp = sheet !== PAGE;
    texture.magFilter = LinearFilter;
    texture.minFilter = sharp ? LinearMipmapLinearFilter : LinearFilter;
    texture.generateMipmaps = sharp;
    if (sharp) texture.anisotropy = anisotropy;
    texture.source.dataReady = false;
    texture.needsUpdate = true;
    return texture;
  }
  /** A small drawing that never changes */
  function newDrawing(width: number, height: number, draw: (c: Ctx) => void) {
    const c = newCanvas(width, height);
    draw(c);
    const texture = keep(new CanvasTexture(c.canvas));
    texture.premultiplyAlpha = true;
    texture.anisotropy = anisotropy;
    return texture;
  }

  const fonts = readFonts();
  const painter = keep(createPainter(fonts));
  let content = initialContent;
  let images: Picture[] = [];
  let pictures = '';
  /** Resolves to true once there are other pictures to draw */
  async function loadPictures() {
    const paths = content.images.slice(0, 3);
    const key = paths.join('|');
    if (key === pictures) return false;
    pictures = key;
    const loaded = await Promise.all(paths.map((path) => loadImage(path, detail > 0.6 ? 640 : 384)));
    if (key !== pictures) return false;
    images = loaded;
    return true;
  }

  const newPrint = (index: number): Print => ({
    index,
    design: designs[index],
    colors: inks(designs[index]),
    button: buttonOf(designs[index]),
    sheets: layerNames.map((_, i) => newTexture(i)),
    page: newTexture(PAGE),
  });
  const textureOf = (print: Print, sheet: number) => (sheet === PAGE ? print.page : print.sheets[sheet]);
  const paint = (design: number, sheet: number) => painter.paint({ design, sheet, scale: scaleOf(sheet) });

  // Finished drawings go to the graphics card in parcels, one per frame
  const parcels: { from: DataTexture; to: DataTexture; row: number; done: () => void }[] = [];
  const region = new Box2();
  function deliver(rowsOf: (width: number) => number) {
    const parcel = parcels[0];
    if (!parcel) return;
    const { from, to } = parcel;
    const { width, height } = from.image as Pixels;
    const until = Math.min(height, parcel.row + rowsOf(width));
    region.min.set(0, parcel.row);
    region.max.set(width, until);
    to.mipmapsAutoUpdate = until === height;
    renderer.copyTextureToTexture(from, to, region, region.min);
    parcel.row = until;
    if (until < height) return;
    parcels.shift();
    parcel.done();
  }
  const send = ({ data, width, height }: Pixels, to: DataTexture) =>
    new Promise<void>((done) => parcels.push({ from: new DataTexture(data, width, height), to, row: 0, done }));
  function sendNow(pixels: Pixels, to: DataTexture) {
    const waiting = parcels.splice(0);
    void send(pixels, to);
    deliver(() => Infinity);
    parcels.push(...waiting);
  }

  // The two designs the sheets know: the one they show and the one that comes next.
  // That one is made ready while the finished page rests.
  let shown = newPrint(0);
  let next = changing && !still ? newPrint(1) : null;
  let ready = false;
  /** Seconds until that starts */
  let rest = 0;
  /** Counts what was started, so that whatever is out of date can stop */
  let errand = 0;

  async function prepare(index: number) {
    if (!next) return;
    const print = next;
    const mine = ++errand;
    ready = false;
    rest = 0;
    parcels.length = 0;
    print.index = index;
    print.design = designs[index];
    print.colors = inks(print.design);
    print.button = buttonOf(print.design);
    for (const sheet of everySheet) {
      const pixels = await paint(index, sheet);
      if (mine !== errand) return;
      await send(pixels, textureOf(print, sheet));
      if (mine !== errand) return;
    }
    dress('B', print);
    ready = true;
  }

  // The first design is drawn while the rest of the scene is built. It doesn't wait long for slow pictures.
  const loading = loadPictures();
  let late = false;
  const first = Promise.race([loading, new Promise<boolean>((resolve) => setTimeout(resolve, 900, false))]).then((loaded) => {
    late = !loaded && content.images.length > 0;
    painter.setArt(content, images);
    return Promise.all(everySheet.map((sheet) => paint(0, sheet)));
  });

  await breathe();

  // ——— The sheets ———

  const plate = keep(createPlate());
  const lamp = new Vector2(-1.4, -1);
  const plane = keep(new PlaneGeometry(1, 1));
  const quad = (fragmentShader: string, uniforms: ShaderMaterial['uniforms'], order: number) => {
    const mesh = new Mesh(plane, keep(new ShaderMaterial({ ...see, vertexShader: printVertex, fragmentShader, uniforms })));
    mesh.renderOrder = order;
    return mesh;
  };

  const names: [number: number, name: string][] = ['Servers', ...layerNames].map((name, i) => [i, name]);
  if (changing) names.push(...designs.map(({ name }, i): [number, string] => [i + 1, name]));
  const labels = newDrawing(LABEL.width, LABEL.height * names.length, (c) => drawLabels(c, names, fonts.mono));
  function addLabel(row: number, order: number, x: number, y: number) {
    const uniforms = {
      uMap: { value: labels },
      uRow: { value: row },
      uRows: { value: names.length },
      uAccent: { value: new Vector3() },
      uInk: { value: new Vector3(0.93, 0.93, 0.92) },
      uTag: { value: new Vector4() },
      uAlpha: { value: 0 },
    };
    const mesh = quad(labelShader, uniforms, order);
    const corner = toScene(x, y);
    mesh.scale.set(LABEL.width * UNIT, LABEL.height * UNIT, 1);
    mesh.position.set(corner.x + (LABEL.width * UNIT) / 2, corner.y, 0.003);
    return { mesh, uniforms };
  }

  const layers = layerNames.map((_, i) => {
    const group = new Group();
    const { face, edge, uniforms } = createSheetMaterials(lamp, i === 0);
    const slab = new Mesh(plate, [keep(face), keep(edge)]);
    slab.renderOrder = i * 10;
    const label = addLabel(i + 1, i * 10 + 3, 38, SHEET.height - 72);
    group.add(slab, label.mesh);
    spin.add(group);
    return { group, slab, uniforms, label, glow: 0, open: initial.spread, z: 0 };
  });

  /** Puts a design's prints and colours on side A or B of every sheet */
  function dress(side: 'A' | 'B', { colors, sheets, page }: Print) {
    layers.forEach(({ uniforms: u }, i) => {
      u[`uArt${side}`].value = sheets[i];
      u[`uPage${side}`].value = page;
      u[`uFace${side}`].value.copy(colors.faces[i]);
      u[`uRim${side}`].value.copy(colors.rim);
      u[`uEdge${side}`].value.copy(colors.edge);
      u[`uLight${side}`].value.copy(colors.light);
    });
  }
  dress('A', shown);
  dress('B', shown);

  // ——— Button ring, cursor, and the design's name below the finished page ———

  const ringUniforms = {
    uSize: { value: new Vector2(1, 1) },
    uBox: { value: new Vector2() },
    uCorner: { value: 0 },
    uLight: { value: new Vector3() },
    uAlpha: { value: 0 },
  };
  const ring = quad(ringShader, ringUniforms, TOP * 10 + 5);
  const arrow = newDrawing(192, 192, (c) => {
    c.scale(2, 2);
    drawCursor(c);
  });
  const cursorUniforms = { uMap: { value: arrow }, uAlpha: { value: 1 } };
  const cursor = quad(cursorShader, cursorUniforms, TOP * 10 + 6);
  layers[TOP].group.add(ring, cursor);

  const caption = changing ? addLabel(COUNT + 1, 90, 6, SHEET.height + 42) : null;
  if (caption) {
    caption.uniforms.uTag.value.w = 0;
    tilt.add(caption.mesh);
  }

  // ——— Behind and below ———

  const light = shown.colors.light.clone();
  const haloUniforms = { uLight: { value: light }, uAlpha: { value: 0 } };
  const halo = quad(haloShader, haloUniforms, -100);
  three.add(halo);

  await breathe();
  const pace: Pace = {
    uLight: { value: light },
    uBeat: { value: 3 },
    uSpin: { value: 0 },
    uFlow: { value: 0 },
    uWork: { value: 0 },
    uRise: { value: 0 },
    uCall: { value: -1 },
  };
  const { edge: groundEdge, uniforms: ground } = createSheetMaterials(lamp, false);
  ground.uLightA.value = light;
  const room = createServers(pace, { geometry: plate, edge: keep(groundEdge), half, radius: RADIUS }, quality === 'high' ? 1 : 0.6, keep);
  const roomLabel = addLabel(0, -45, 38, SHEET.height - 72);
  roomLabel.uniforms.uAccent.value = light;
  room.group.add(roomLabel.mesh);
  spin.add(room.group);
  // One stretch of cable below every sheet
  const cables = layers.map((_, i) => {
    const cable = room.addCables(i * 10 - 1);
    spin.add(cable.mesh);
    return cable;
  });
  await breathe();

  // ——— Moving ———

  const targets = { ...initial };
  const now = { ...initial };
  const fit = { iso: 1, facing: 1, gap: 1, lift: 0, halo: 1 };
  const pointer = { x: 0, y: 0, inside: false, idle: Infinity };
  const look = { x: 0, y: 0 };
  const spot = { ...spotIn(shown.design, 'away') };
  const path = { x: spot.x, y: spot.y, to: 'away' as Spot, time: 1 };
  const click = { age: Infinity, x: 0, y: 0 };
  /** Seconds since the next design was sent up, or -1 */
  let sending = -1;
  /** The words changed while a design was on its way */
  let stale = false;
  let overButton = 0;

  const raycaster = new Raycaster();
  const inverse = new Matrix4();
  const ray = raycaster.ray.clone();
  const ndc = new Vector2();

  /** Finds the pointer on a sheet, in scene units, or null when it's beside it */
  function pointOn(index: number) {
    inverse.copy(layers[index].group.matrixWorld).invert();
    ray.copy(raycaster.ray).applyMatrix4(inverse);
    const t = -ray.origin.z / ray.direction.z;
    const x = ray.origin.x + ray.direction.x * t;
    const y = ray.origin.y + ray.direction.y * t;
    return Math.abs(x) < half.x && Math.abs(y) < half.y ? { x, y } : null;
  }

  /** How far sheet `i` has come with its change, 0 to 1 */
  const swapOf = (i: number) => (sending < 0 ? 0 : clamp((sending - LEAD - i * STAGGER) / SWEEP));

  function finishChange() {
    if (!next) return;
    [shown, next] = [next, shown];
    dress('A', shown);
    light.copy(shown.colors.light);
    sending = -1;
    next.index = (shown.index + 1) % designs.length;
    ready = false;
    // Until then the page has closed again and hardly anything moves
    rest = 1.8;
    if (stale) void redraw();
  }

  function place(elapsed: number) {
    const turn = smooth(now.turn);
    const sway = still ? 0 : turn * Math.sin(elapsed * 0.55);
    tilt.rotation.x = mix(TILT, 0, turn) - look.y * mix(0.07, 0.16, turn) + sway * 0.02;
    spin.rotation.z = mix(SPIN, 0, turn) + look.x * mix(0.1, 0, turn);
    tilt.rotation.y = look.x * mix(0.03, 0.22, turn) - turn * 0.1 + sway * 0.05;
    tilt.scale.setScalar(mix(fit.iso, fit.facing, turn));
    tilt.position.y = fit.lift * (1 - turn);

    const paper = 1 - now.finish;
    const coming = next ?? shown;
    for (let i = 0; i < COUNT; i++) {
      const { group, slab, uniforms: u, label, glow, open } = layers[i];
      const arrived = smooth(clamp(now.build - i));
      const apart = smooth(open);
      const gap = Math.max(0.004, fit.gap * apart);
      const drift = still ? 0 : Math.sin(elapsed * 0.7 + i * 0.95) * 0.028 * apart;
      const z = (i - TOP / 2) * gap + (BASEMENT / 2) * apart + drift + (1 - arrived) * 1.7 + glow * 0.09 * apart;
      layers[i].z = z;
      group.position.z = z;
      group.visible = arrived > 0.001;

      // Grid, wireframe and notes are scaffolding: they leave the finished page
      const print = i < 2 || i === TOP ? paper : 1;
      const plain = i === 0 ? 1 : paper;
      const swap = swapOf(i);
      u.uAlpha.value = arrived;
      u.uSlab.value = plain;
      u.uPrint.value = print;
      u.uGlow.value = glow;
      u.uGap.value = gap;
      u.uSwap.value = swap;
      u.uFinish.value = now.finish;
      // Shade only while there's room between the sheets
      u.uShadeA.value = shown.colors.shades[i] * apart;
      u.uShadeB.value = coming.colors.shades[i] * apart;
      // A sheet with nothing left to show isn't drawn at all
      slab.visible = Math.max(plain, print) > 0.004;

      const alpha = arrived * smooth(open * 1.6 - 0.5) * paper * (0.78 + 0.22 * glow);
      label.mesh.visible = alpha > 0.004;
      if (label.mesh.visible) {
        const { colors } = swap > 0.15 ? coming : shown;
        const { uAccent, uInk, uTag, uAlpha } = label.uniforms;
        uAccent.value.copy(colors.accents[i]);
        uInk.value.copy(colors.ink);
        // On film the label needs a tag, or it would get lost in the text below
        uTag.value.copy(colors.tag);
        if (i < 3) uTag.value.w = 0;
        uAlpha.value = alpha;
      }
    }

    // The room takes on the light of the next design first
    if (sending >= 0) light.lerpVectors(shown.colors.light, coming.colors.light, smooth(sending / LEAD));
    haloUniforms.uAlpha.value = mix(0.2, 0.3, turn) + 0.05 * now.work;
    halo.scale.set(fit.halo, VIEW_HEIGHT, 1);

    const rise = smooth((now.spread - 0.12) / 0.6);
    const floor = layers[0].z - Math.max(0.06, BASEMENT * smooth(layers[0].open));
    room.group.visible = rise > 0.004;
    room.group.position.z = floor;
    pace.uRise.value = rise;
    ground.uAlpha.value = rise;
    ground.uGlow.value = 0.35 + 0.65 * now.work;
    roomLabel.uniforms.uAlpha.value = smooth(now.spread * 1.6 - 0.5) * 0.9;
    room.range.uBottom.value = floor;
    room.range.uTop.value = layers[TOP].z;
    const wired = smooth(now.spread * 1.8 - 0.7);
    for (let i = 0; i < COUNT; i++) {
      const { mesh, uniforms } = cables[i];
      uniforms.uFrom.value = i ? layers[i - 1].z : floor;
      uniforms.uTo.value = layers[i].z;
      uniforms.uAlpha.value = wired * smooth(clamp(now.build - i));
      mesh.visible = uniforms.uAlpha.value > 0.004;
    }

    // The ring stays with the main button, also while that changes its place and shape
    const reached = smooth(clamp(now.build - TOP));
    const wave = clamp(click.age / 0.7);
    const spreading = wave > 0 && wave < 1;
    ringUniforms.uAlpha.value = reached * (spreading ? 1 - wave : mix(paper, 1, overButton));
    ring.visible = ringUniforms.uAlpha.value > 0.004;
    if (ring.visible) {
      const swap = smooth(swapOf(TOP));
      const [a, b] = [shown.button, coming.button];
      const grow = 0.04 + (spreading ? wave * 0.16 : 0);
      const w = mix(a[2], b[2], swap) + grow;
      const h = mix(a[3], b[3], swap) + grow;
      const corner = mix(a[4], b[4], swap);
      ringUniforms.uBox.value.set(w, h);
      ringUniforms.uCorner.value = corner ? corner + grow : 0.012;
      ringUniforms.uSize.value.set(w * 2 + 0.3, h * 2 + 0.3);
      ringUniforms.uLight.value.lerpVectors(shown.colors.light, coming.colors.light, swap);
      ring.position.set(mix(a[0], b[0], swap), mix(a[1], b[1], swap), 0.004);
      ring.scale.set(w * 2 + 0.3, h * 2 + 0.3, 1);
    }

    // The tip of the arrow is at 20, 16 of 96
    const pressed = click.age < 0.3 ? Math.sin((click.age / 0.3) * Math.PI) : 0;
    const size = 96 * UNIT * (1 - pressed * 0.16);
    cursor.scale.setScalar(size);
    cursor.position.set(spot.x + size * (0.5 - 20 / 96), spot.y - size * (0.5 - 16 / 96), 0.012);
    cursorUniforms.uAlpha.value = reached;
    const fading = clamp(1 - click.age / 0.9);
    layers[0].uniforms.uClick.value.set(click.x, click.y, Math.min(click.age, 9) * 4.6, fading * fading);

    if (caption) {
      const { uRow, uAccent, uAlpha } = caption.uniforms;
      const arrived = sending >= 0 && swapOf(TOP) > 0.5;
      uRow.value = COUNT + 1 + (arrived ? coming : shown).index;
      uAccent.value.copy((arrived ? coming : shown).colors.light);
      uAlpha.value = smooth(now.finish * 3 - 2) * turn * 0.85;
      caption.mesh.visible = uAlpha.value > 0.004;
    }
  }

  /** Draws the page anew, after its words or pictures have changed */
  async function redraw(): Promise<void> {
    painter.setArt(content, images);
    stale = sending >= 0;
    if (stale) return;
    const print = shown;
    const sheets = [2, 3];
    const drawings = await Promise.all(sheets.map((sheet) => paint(print.index, sheet)));
    if (print !== shown) return redraw();
    drawings.forEach((pixels, i) => sendNow(pixels, print.sheets[sheets[i]]));
    if (still) scene.frame(0, 0);
    if (next && sending < 0) await prepare(next.index);
  }

  const scene: LayerStackScene = {
    canvas,
    targets,
    onFrame: null,

    setContent(to) {
      if (JSON.stringify(to) === JSON.stringify(content)) return;
      content = to;
      void redraw();
      void loadPictures().then((changed) => {
        if (changed) void redraw();
      });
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

    aim(to) {
      path.x = spot.x;
      path.y = spot.y;
      path.to = to;
      path.time = 0;
    },

    press() {
      click.age = 0;
      click.x = spot.x;
      click.y = spot.y;
    },

    change() {
      if (!ready || sending >= 0) return false;
      sending = 0;
      return true;
    },

    resize(width, height, pixelRatio) {
      renderer.setDrawingBufferSize(width, height, pixelRatio);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();

      const viewWidth = VIEW_HEIGHT * camera.aspect;
      const across = (half.x * Math.cos(SPIN) + half.y * Math.sin(SPIN)) * 2;
      const deep = (half.x * Math.sin(SPIN) + half.y * Math.cos(SPIN)) * 2 * Math.cos(TILT);
      const up = Math.sin(-TILT);
      // On a wide, low stage the sheets move closer together, so they can stay large
      const low = camera.aspect > 1.1;
      const usable = VIEW_HEIGHT * (low ? 0.91 : 0.95);
      const [least, most] = low ? [0.42, 0.7] : [0.66, 0.95];
      fit.iso = Math.min((viewWidth * 0.93) / across, usable / (deep + (BASEMENT + TOP * least) * up));
      fit.gap = clamp(((usable / fit.iso - deep) / up - BASEMENT) / TOP, least, most);
      fit.facing = Math.min((viewWidth * 0.9) / WIDTH, (VIEW_HEIGHT * 0.86) / HEIGHT);
      // It ends where the picture ends, so there's never an edge
      fit.halo = Math.min(viewWidth, 9.5);

      // What's in front looks larger, so the middle of the stack isn't the middle of the picture
      const reach = (side: 1 | -1) => {
        const y = (side * deep) / 2 / Math.cos(TILT);
        const z = (side * (TOP * fit.gap + BASEMENT)) / 2;
        const nearer = (y * Math.sin(TILT) + z * Math.cos(TILT)) * fit.iso;
        return ((y * Math.cos(TILT) + z * up) * fit.iso * DISTANCE) / (DISTANCE - nearer);
      };
      fit.lift = -(reach(1) + reach(-1)) / 2;
      // Setting the size clears the canvas, so draw again right away
      scene.frame(0, 0);
    },

    frame(delta, elapsed) {
      scene.onFrame?.(delta);
      if (next && rest > 0) {
        rest -= delta;
        if (rest <= 0) void prepare(next.index);
      }
      if (delta && sending < 0) deliver((width) => Math.ceil(PARCEL / (width * 4)));

      now.spread = approach(now.spread, targets.spread, 3.4, delta);
      now.turn = approach(now.turn, targets.turn, 3, delta);
      now.finish = approach(now.finish, targets.finish, 4.5, delta);
      now.build = approach(now.build, targets.build, 4.2, delta);
      now.work = approach(now.work, targets.work, 3.2, delta);

      pointer.idle += delta;
      click.age += delta;
      if (sending >= 0) {
        sending += delta;
        if (swapOf(TOP) >= 1) finishChange();
      }

      pace.uWork.value = now.work;
      pace.uBeat.value = (pace.uBeat.value + delta * mix(2.4, 12, now.work)) % BEATS;
      pace.uSpin.value = (pace.uSpin.value + delta * mix(2.4, 15, now.work)) % (Math.PI * 200);
      pace.uFlow.value = (pace.uFlow.value + delta * mix(0.7, 2.6, now.work)) % 1000;
      // The click leaves the page and reaches the servers a second later
      const falling = (click.age - 0.7) / 0.95;
      pace.uCall.value = falling > 0 && falling < 1.1 ? 1.05 - falling : -1;

      look.x = approach(look.x, pointer.inside ? clamp(pointer.x, -1.6, 1.6) : 0, 3, delta);
      look.y = approach(look.y, pointer.inside ? clamp(pointer.y, -1.6, 1.6) : 0, 3, delta);

      let hovered = -1;
      let goal: { x: number; y: number } | null = null;
      if (pointer.inside && pointer.idle < 4) {
        ndc.set(pointer.x, pointer.y);
        raycaster.setFromCamera(ndc, camera);
        goal = pointOn(TOP);
        hovered = goal ? TOP : -1;
        for (let i = TOP - 1; i >= 0 && hovered < 0; i--) if (pointOn(i)) hovered = i;
      }
      if (!still) {
        path.time += delta / 1.15;
        if (goal) {
          spot.x = approach(spot.x, goal.x, 14, delta);
          spot.y = approach(spot.y, goal.y, 14, delta);
          path.x = spot.x;
          path.y = spot.y;
          path.time = 0;
        } else {
          const end = spotIn((sending >= 0 && next ? next : shown).design, path.to);
          const t = smooth(path.time);
          spot.x = mix(path.x, end.x, t);
          spot.y = mix(path.y, end.y, t) + Math.sin(t * Math.PI) * 0.18;
        }
      }
      lamp.x = approach(lamp.x, spot.x, 5, delta);
      lamp.y = approach(lamp.y, spot.y, 5, delta);

      const [x, y, w, h] = shown.button;
      const over = Math.abs(spot.x - x) < w && Math.abs(spot.y - y) < h ? 1 : 0;
      overButton = approach(overButton, over, 10, delta);

      for (let i = 0; i < COUNT; i++) {
        const layer = layers[i];
        // The top sheets leave first and arrive last
        layer.open = approach(layer.open, targets.spread, targets.spread > layer.open ? 2.9 + i * 0.35 : 4.6 - i * 0.35, delta);
        layer.glow = approach(layer.glow, i === hovered && now.spread > 0.4 ? 1 : 0, 7, delta);
      }

      place(elapsed);
      renderer.render(three, camera);
    },

    async restore() {
      // Everything on the graphics card is gone. Small drawings come back by themselves, the sheets don't.
      sending = -1;
      parcels.length = 0;
      light.copy(shown.colors.light);
      dress('B', shown);
      const print = shown;
      const drawings = await Promise.all(everySheet.map((sheet) => paint(print.index, sheet)));
      drawings.forEach((pixels, i) => sendNow(pixels, textureOf(print, everySheet[i])));
      if (next) void prepare(next.index);
    },

    dispose() {
      pictures = '';
      errand++;
      parcels.length = 0;
      disposables.forEach((item) => item.dispose());
      renderer.dispose();
    },
  };

  // Everything goes to the graphics card piece by piece while nobody sees it yet: the drawings, and then
  // every part once, the machines too. That way nothing stalls when it appears for the first time.
  await renderer.compileAsync(three, camera);
  const drawings = await first;
  for (const [i, pixels] of drawings.entries()) {
    sendNow(pixels, textureOf(shown, everySheet[i]));
    await breathe();
  }
  const parts: Object3D[] = [];
  three.traverse((part) => {
    if (part instanceof Mesh) parts.push(part);
  });
  let since = performance.now();
  for (const part of parts) {
    const { visible } = part;
    part.visible = true;
    renderer.render(part, camera);
    part.visible = visible;
    if (performance.now() - since < 5) continue;
    await breathe();
    since = performance.now();
  }
  place(0);
  if (next) rest = 1;
  else painter.rest();
  if (late) void loading.then(redraw);
  return scene;
}
