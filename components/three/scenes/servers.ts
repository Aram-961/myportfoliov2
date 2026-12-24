import {
  BoxGeometry,
  CanvasTexture,
  CylinderGeometry,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  type BufferGeometry,
  type IUniform,
} from 'three';

import type { Ctx } from './designs/kit';

// The machines below the page. Everything that blinks, turns, slides or flows is
// worked out on the graphics card from a few numbers, so a full room of servers
// takes three draw calls and next to no script.

/** Numbers the whole room shares. They add up over time, so changing the pace never makes anything jump. */
export type Pace = {
  uLight: IUniform;
  /** Counts blinks, turns of the fans and the distance the data has travelled */
  uBeat: IUniform<number>;
  uSpin: IUniform<number>;
  uFlow: IUniform<number>;
  /** 0 = idling, 1 = building a page */
  uWork: IUniform<number>;
  /** 0 = lowered into the floor, 1 = standing */
  uRise: IUniform<number>;
  /** Where the visitor's click is on its way down, from 1 (the page) to 0 (the floor) */
  uCall: IUniform<number>;
};

const hash = /* glsl */ `
  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
`;

// ——— Boxes: racks, the servers in them, coolers, and a lift that looks after the front row ———

const kinds = { rack: 0, front: 1, side: 2, cooler: 3, rail: 4, lift: 5, tray: 6 } as const;

/** Servers in a rack, the height of one with its gap, and how high the lowest one sits */
const LEVELS = 5;
const STEP = 0.158;
const FOOT = 0.035;
/** Racks in the front row, from left to right. The lift visits them in this order, over and over. */
const FRONT_ROW = [-1.24, -0.5, 0.96, 1.72];
const FRONT_Y = -0.82;
const VISITS = [0, 2, 1, 3];
/** Beats the lift needs for one server: getting there, pulling it out, pushing it back in */
const VISIT = 18;
/** The beat starts over after this many, a whole number of rounds of the lift */
export const BEATS = VISIT * VISITS.length * 57;
/** How fast the other servers slide in and out. A whole number of times until then, so they don't jump either. */
const SLIDE = (Math.PI * 2 * 137) / BEATS;

const boxVertex = /* glsl */ `
  attribute vec4 place;
  attribute vec4 size;
  uniform float uBeat;
  uniform float uWork;
  uniform float uRise;
  varying vec3 vNormalL;
  varying vec2 vAt;
  varying vec2 vSpan;
  varying float vHeight;
  flat varying float vSeed;
  flat varying float vKind;
  ${hash}
  // The lift goes from server to server
  vec2 visit(float n) {
    float turn = mod(n, ${VISITS.length.toFixed(1)});
    float x = ${VISITS.map((rack, i) => `${i < VISITS.length - 1 ? `turn < ${i}.5 ? ` : ''}${FRONT_ROW[rack].toFixed(2)}`).join(' : ')};
    return vec2(x, ${FOOT} + floor(hash(vec2(n, 3.0)) * ${LEVELS.toFixed(1)}) * ${STEP});
  }
  void main() {
    vec3 p = position * size.xyz;
    vNormalL = normal;
    vSeed = place.w;
    vKind = size.w;
    // Position on this face, from its lower left corner
    if (abs(normal.z) > 0.5) { vAt = p.xy + size.xy * 0.5; vSpan = size.xy; }
    else if (abs(normal.y) > 0.5) { vAt = vec2(p.x + size.x * 0.5, p.z); vSpan = size.xz; }
    else { vAt = vec2(size.y * 0.5 - p.y, p.z); vSpan = size.yz; }
    float turn = uBeat / ${VISIT.toFixed(1)};
    vec2 stop = visit(floor(turn));
    float since = fract(turn);
    if (vKind >= 5.0) {
      vec2 at = mix(visit(floor(turn) - 1.0), stop, smoothstep(0.0, 0.46, since));
      p.x += at.x;
      if (vKind == 6.0) p.z += at.y;
    }
    // Servers slide out: in the front row the one the lift has come for, elsewhere now and then
    if (vKind == 1.0 && place.y < ${FRONT_Y.toFixed(2)}) {
      if (abs(place.x - stop.x) + abs(place.z - stop.y) < 0.05) p.y -= 0.16 * smoothstep(0.48, 0.6, since) * (1.0 - smoothstep(0.84, 0.97, since));
    } else if (vKind == 2.0) {
      p.x -= 0.16 * pow(max(0.0, sin(uBeat * ${SLIDE.toFixed(6)} + vSeed * 43.0)), 12.0) * uWork;
    }
    p += place.xyz;
    vHeight = p.z;
    p.z *= uRise;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const boxFragment = /* glsl */ `
  uniform vec3 uLight;
  uniform float uBeat;
  uniform float uSpin;
  uniform float uFlow;
  uniform float uWork;
  varying vec3 vNormalL;
  varying vec2 vAt;
  varying vec2 vSpan;
  varying float vHeight;
  flat varying float vSeed;
  flat varying float vKind;
  ${hash}
  vec2 px;
  float box(vec2 a, vec2 b) {
    vec2 inside = smoothstep(a - px, a + px, vAt) * (1.0 - smoothstep(b - px, b + px, vAt));
    return inside.x * inside.y;
  }
  float ring(float d, float r, float w) {
    float s = fwidth(d);
    return 1.0 - smoothstep(w, w + s, abs(d - r));
  }
  void main() {
    px = fwidth(vAt) * 0.6;
    bool top = vNormalL.z > 0.5;
    bool front = vNormalL.y < -0.5;
    vec3 color = top ? vec3(0.135, 0.138, 0.155) : front ? vec3(0.075, 0.077, 0.09) : vec3(0.048, 0.049, 0.059);
    float lights = 0.0;

    if (vKind == 0.0 && !top) {
      // The rack: strips of light down both sides, and vents where there are no servers
      float strip = box(vec2(0.012, 0.03), vec2(0.026, vSpan.y - 0.03)) + box(vec2(vSpan.x - 0.026, 0.03), vec2(vSpan.x - 0.012, vSpan.y - 0.03));
      float run = fract(vAt.y * 1.3 - uFlow * 0.55 + vSeed);
      lights += strip * (0.3 + uWork * 0.35 + (0.35 + uWork * 0.6) * pow(run, 5.0));
      float vent = step(0.5, fract(vAt.y * 22.0)) * box(vec2(0.07, 0.07), vSpan - 0.07);
      color *= 1.0 - vent * 0.42;
    }

    if (vKind == 1.0 && front || vKind == 2.0 && vNormalL.x < -0.5) {
      float mid = vSpan.y * 0.5;
      color *= 1.25;
      // Status light
      float awake = step(0.25, hash(vec2(vSeed * 91.0, floor(uBeat * 0.6 + vSeed * 9.0))));
      float d = length(vAt - vec2(0.055, mid));
      lights += (1.0 - smoothstep(0.016, 0.016 + px.y * 2.0, d)) * (0.3 + awake) + awake * 0.35 * exp(-d * d * 900.0);
      // Drive bays, each with its own light
      float n = floor((vAt.x - 0.11) / 0.068);
      if (n >= 0.0 && n < 4.0) {
        float left = 0.11 + n * 0.068;
        color *= 1.0 - 0.6 * box(vec2(left + 0.006, 0.022), vec2(left + 0.06, vSpan.y - 0.022));
        float on = step(0.5 - uWork * 0.22, hash(vec2(n + vSeed * 57.0, floor(uBeat + hash(vec2(n, vSeed)) * 11.0))));
        lights += box(vec2(left + 0.017, mid - 0.014), vec2(left + 0.049, mid + 0.014)) * (0.1 + on * 0.95);
      }
      // How busy it is
      float level = 0.2 + 0.35 * hash(vec2(vSeed * 13.0, floor(uBeat * 0.5))) + uWork * 0.45;
      float meter = (vAt.x - 0.42) / (vSpan.x - 0.05 - 0.42);
      lights += box(vec2(0.42, mid - 0.013), vec2(vSpan.x - 0.05, mid + 0.013)) * mix(0.1, 0.8, 1.0 - smoothstep(level, level + 0.06, meter));
    }

    if (vKind == 3.0) {
      if (top) {
        // A cooler: the fan turns faster when there's work
        vec2 q = vAt - vSpan * 0.5;
        float r = min(vSpan.x, vSpan.y) * 0.4;
        float d = length(q);
        float a = atan(q.y, q.x) - uSpin * (vSeed > 0.5 ? 1.0 : -1.0);
        float blade = smoothstep(-0.25, 0.35, sin(a * 5.0 + (vSeed > 0.5 ? 1.0 : -1.0) * d * 16.0));
        float inside = 1.0 - smoothstep(r - px.x, r + px.x, d);
        color = mix(color, mix(vec3(0.02), vec3(0.24, 0.245, 0.27), blade), inside);
        color = mix(color, vec3(0.32), 1.0 - smoothstep(r * 0.2, r * 0.2 + px.x * 2.0, d));
        lights += ring(d, r * 1.08, 0.008) * (0.55 + 0.45 * uWork) + inside * (0.06 + 0.12 * uWork);
      } else {
        color *= 1.0 - step(0.5, fract(vAt.x * 16.0)) * box(vec2(0.05), vSpan - 0.05) * 0.45;
        lights += box(vec2(0.05, vSpan.y - 0.036), vec2(vSpan.x - 0.05, vSpan.y - 0.022)) * 0.5;
      }
    }

    if (vKind >= 4.0) {
      color = top ? vec3(0.3, 0.305, 0.33) : front ? vec3(0.2, 0.204, 0.225) : vec3(0.12, 0.122, 0.135);
      if (vKind == 6.0 && !top) lights += 0.9;
    }

    // Edges catch the light, the floor throws some of it back
    vec2 b = min(vAt, vSpan - vAt);
    float edge = 1.0 - smoothstep(0.0, max(px.x, px.y) * 2.2, min(b.x, b.y));
    color += edge * (top ? 0.17 : 0.1);
    color += uLight * (0.09 + 0.1 * uWork) * exp(-vHeight * 5.0) * (top ? 0.0 : 1.0);
    color += mix(uLight, vec3(1.0), 0.18 * min(1.0, lights)) * lights;
    gl_FragColor = vec4(color, 1.0);
  }
`;

type BoxSpec = { x: number; y: number; z: number; w: number; d: number; h: number; kind: number; seed: number };

/** A rack with its servers. Racks along the left edge open to the left. */
function rack(x: number, y: number, seed: number, left = false): BoxSpec[] {
  const w = 0.68;
  const d = 0.56;
  const body = { x, y, z: 0, w: left ? d : w, d: left ? w : d, h: LEVELS * STEP + 0.06, kind: kinds.rack, seed };
  return [
    body,
    ...Array.from({ length: LEVELS }, (_, i) => ({
      x: left ? x - 0.03 : x,
      y: left ? y : y - 0.03,
      z: FOOT + i * STEP,
      w: left ? d : w - 0.09,
      d: left ? w - 0.09 : d,
      h: STEP - 0.024,
      kind: left ? kinds.side : kinds.front,
      seed: (seed * 7.13 + i * 0.317) % 1,
    })),
  ];
}
const cooler = (x: number, y: number, seed: number): BoxSpec => ({ x, y, z: 0, w: 0.66, d: 0.6, h: 0.3, kind: kinds.cooler, seed });

/** The lift: a foot on a rail, two masts with a bar on top, and a tray that goes up and down between them */
function lift(): BoxSpec[] {
  const y = FRONT_Y - 0.385;
  const part = (x: number, dy: number, z: number, w: number, d: number, h: number, kind: number = kinds.lift): BoxSpec => ({ x, y: y + dy, z, w, d, h, kind, seed: 0 });
  const [first, last] = [FRONT_ROW[0], FRONT_ROW[FRONT_ROW.length - 1]];
  const tall = LEVELS * STEP + 0.17;
  return [
    part((first + last) / 2, 0, 0, last - first + 0.86, 0.03, 0.014, kinds.rail),
    part(0, 0, 0.014, 0.79, 0.1, 0.04),
    part(-0.375, 0, 0.05, 0.028, 0.044, tall),
    part(0.375, 0, 0.05, 0.028, 0.044, tall),
    part(0, 0, tall + 0.03, 0.778, 0.044, 0.03),
    part(0, -0.01, -0.03, 0.72, 0.13, 0.024, kinds.tray),
  ];
}

const boxes: BoxSpec[] = [
  // Front to back, so the graphics card can skip whatever is hidden
  ...lift(),
  ...FRONT_ROW.flatMap((x, i) => rack(x, FRONT_Y, [0.59, 0.19, 0.83, 0.37][i])),
  cooler(-1.95, -0.5, 0.8),
  ...rack(-1.93, 0.28, 0.67, true),
  ...rack(-1.93, 1.02, 0.41, true),
  ...rack(0.1, 0.08, 0.23),
  cooler(0.86, 0.08, 0.2),
  ...rack(1.62, 0.08, 0.91),
  ...rack(-0.66, 0.95, 0.77),
  ...rack(0.1, 0.95, 0.31),
  ...rack(0.86, 0.95, 0.57),
  ...rack(1.62, 0.95, 0.13),
];

// ——— Round ones: databases ———

const discVertex = /* glsl */ `
  attribute vec4 place;
  uniform float uRise;
  varying vec3 vLocal;
  varying float vCap;
  flat varying float vSeed;
  void main() {
    vLocal = position;
    vCap = normal.z;
    vSeed = place.w;
    vec3 p = position * vec3(0.31, 0.31, 0.2) + place.xyz;
    p.z *= uRise;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const discFragment = /* glsl */ `
  uniform vec3 uLight;
  uniform float uSpin;
  uniform float uWork;
  varying vec3 vLocal;
  varying float vCap;
  flat varying float vSeed;
  void main() {
    vec3 color;
    float lights = 0.0;
    if (vCap > 0.5) {
      float d = length(vLocal.xy);
      float s = fwidth(d);
      color = vec3(0.135, 0.138, 0.155) + 0.16 * smoothstep(1.0 - s * 2.5, 1.0, d);
      lights = (1.0 - smoothstep(0.02, 0.02 + s, abs(d - 0.66))) * 0.6;
    } else {
      // A light runs around every disc while it reads
      float turn = atan(vLocal.y, vLocal.x) / 6.28318;
      float shade = 0.6 + 0.4 * dot(normalize(vLocal.xy), normalize(vec2(-0.2, -1.0)));
      color = vec3(0.085, 0.087, 0.1) * shade;
      float s = fwidth(vLocal.z);
      float band = 1.0 - smoothstep(0.07, 0.07 + s, abs(vLocal.z - 0.5));
      float run = fract(turn - uSpin / 6.28318 * 0.28 * (vSeed > 0.5 ? 1.0 : -1.0) + vSeed);
      lights = band * (0.2 + 0.2 * uWork + pow(run, 6.0) * 1.1);
      color += 0.12 * smoothstep(1.0 - s * 2.0, 1.0, vLocal.z);
      color += uLight * 0.05;
    }
    color += mix(uLight, vec3(1.0), 0.2 * min(1.0, lights)) * lights;
    gl_FragColor = vec4(color, 1.0);
  }
`;

const discs = [
  [0.86, 0.82],
  [0.23, -0.82],
  [-1.24, 0.1],
].flatMap(([x, y], stack) => [0, 1, 2].map((i) => [x, y, i * 0.245, (stack * 0.37 + i * 0.29 + 0.1) % 1]));

// ——— The floor, with the tracks the data runs along ———

/** Where cables go up to the page. They stand along the two edges facing the viewer. */
const risers: [x: number, y: number][] = [
  [-1.0, -1.33],
  [-0.32, -1.27],
  [0.42, -1.34],
  [1.16, -1.27],
  [1.9, -1.33],
  [-2.23, -0.62],
  [-2.17, 0.02],
  [-2.23, 0.66],
  [-2.17, 1.2],
];

const tracks: [x: number, y: number][][] = [
  [[-1.24, -1.1], [-1.24, -1.21], [-1.12, -1.33], [-1.0, -1.33]],
  [[-0.5, -1.1], [-0.5, -1.17], [-0.4, -1.27], [-0.32, -1.27]],
  [[-0.72, -1.1], [-0.72, -1.27], [-0.62, -1.37], [0.36, -1.37], [0.42, -1.34]],
  [[0.23, -1.12], [0.23, -1.21], [0.29, -1.27], [1.16, -1.27]],
  [[0.86, -1.1], [0.86, -1.17], [0.78, -1.25]],
  [[1.06, -1.1], [1.06, -1.24], [1.18, -1.36], [1.84, -1.36], [1.9, -1.33]],
  [[1.72, -1.1], [1.72, -1.22], [1.9, -1.33]],
  [[-2.0, -0.2], [-2.0, -0.12], [-2.17, 0.02]],
  [[-2.22, 0.28], [-2.28, 0.34], [-2.28, 0.6], [-2.23, 0.66]],
  [[-2.22, 0.1], [-2.17, 0.02]],
  [[-2.22, 1.02], [-2.17, 1.2]],
  [[-2.22, 0.82], [-2.23, 0.66]],
  [[-2.28, -0.5], [-2.23, -0.62]],
];
/** Longest track the map can hold. Its distance from the start is stored in one colour channel. */
const REACH = 2.6;

/** Red: a track. Green: how far along it. Blue: the glow below a machine. */
function drawFloor(c: Ctx, scale: number, half: { x: number; y: number }) {
  c.setTransform(scale, 0, 0, -scale, half.x * scale, half.y * scale);
  c.fillStyle = '#000';
  c.fillRect(-half.x, -half.y, half.x * 2, half.y * 2);
  c.globalCompositeOperation = 'lighter';
  const glow = (x: number, y: number, w: number, d: number) => {
    c.save();
    c.translate(x, y);
    c.scale(w, d);
    const light = c.createRadialGradient(0, 0, 0.25, 0, 0, 1);
    light.addColorStop(0, 'rgb(0, 0, 210)');
    light.addColorStop(1, 'rgb(0, 0, 0)');
    c.fillStyle = light;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  };
  boxes.filter((box) => box.kind === kinds.rack || box.kind === kinds.cooler).forEach((box) => glow(box.x, box.y, box.w * 0.95, box.d * 0.95));
  discs.filter((disc) => disc[2] === 0).forEach(([x, y]) => glow(x, y, 0.55, 0.55));
  c.globalCompositeOperation = 'source-over';
  c.lineWidth = 0.02;
  c.lineCap = 'butt';
  tracks.forEach((points, track) => {
    let far = track * 0.07;
    for (let i = 1; i < points.length; i++) {
      const [x0, y0] = points[i - 1];
      const [x1, y1] = points[i];
      const length = Math.hypot(x1 - x0, y1 - y0);
      const shade = c.createLinearGradient(x0, y0, x1, y1);
      shade.addColorStop(0, `rgb(255, ${(far / REACH) * 255}, 0)`);
      shade.addColorStop(1, `rgb(255, ${((far + length) / REACH) * 255}, 0)`);
      c.strokeStyle = shade;
      c.beginPath();
      c.moveTo(x0, y0);
      c.lineTo(x1, y1);
      c.stroke();
      far += length;
    }
  });
  c.fillStyle = 'rgb(255, 0, 0)';
  for (const [x, y] of risers) {
    c.beginPath();
    c.arc(x, y, 0.036, 0, Math.PI * 2);
    c.fill();
  }
}

const floorVertex = /* glsl */ `
  uniform vec2 uHalf;
  varying vec2 vPos;
  varying vec2 vMap;
  void main() {
    vPos = position.xy;
    vMap = position.xy / uHalf * 0.5 + 0.5;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const floorFragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec3 uLight;
  uniform float uFlow;
  uniform float uWork;
  uniform float uRise;
  uniform vec2 uHalf;
  uniform float uRadius;
  varying vec2 vPos;
  varying vec2 vMap;
  void main() {
    vec2 q = abs(vPos) - uHalf + uRadius;
    float edge = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRadius;
    vec3 map = texture2D(uMap, vMap).rgb;
    vec2 tile = abs(fract(vPos / 0.36 + 0.5) - 0.5) * 0.36;
    vec2 s = fwidth(vPos);
    float seam = 1.0 - min(smoothstep(0.0, s.x * 1.3, tile.x), smoothstep(0.0, s.y * 1.3, tile.y));
    vec3 color = vec3(0.04, 0.041, 0.05) + seam * 0.04;
    float run = fract(map.g / max(map.r, 0.02) * ${(REACH / 0.55).toFixed(3)} - uFlow);
    color += uLight * map.r * (0.2 + 0.12 * uWork + (0.5 + 0.5 * uWork) * pow(run, 7.0));
    color += uLight * map.b * (0.13 + 0.2 * uWork);
    float rim = 1.0 - smoothstep(0.0, fwidth(edge) * 1.6, abs(edge + 0.012));
    color = mix(color, uLight * 0.9 + 0.06, rim * 0.62);
    float alpha = 0.93 * smoothstep(0.0, 0.35, uRise);
    gl_FragColor = vec4(color * alpha, alpha);
  }
`;

// ——— Cables ———

// Always as wide as they should look, whatever the angle: the corners move sideways on screen.
const cableVertex = /* glsl */ `
  attribute vec3 foot;
  uniform float uFrom;
  uniform float uTo;
  uniform float uTop;
  uniform float uBottom;
  varying float vAcross;
  varying float vHigh;
  flat varying float vSeed;
  void main() {
    float z = mix(uFrom, uTo, position.y);
    vAcross = position.x * 2.0;
    vHigh = (z - uBottom) / max(0.001, uTop - uBottom);
    vSeed = foot.z;
    vec4 eye = modelViewMatrix * vec4(foot.xy, z, 1.0);
    eye.x += position.x * 0.13;
    gl_Position = projectionMatrix * eye;
  }
`;

const cableFragment = /* glsl */ `
  uniform vec3 uLight;
  uniform float uFlow;
  uniform float uWork;
  uniform float uCall;
  uniform float uAlpha;
  varying float vAcross;
  varying float vHigh;
  flat varying float vSeed;
  void main() {
    float across = abs(vAcross);
    float thread = 1.0 - smoothstep(0.1, 0.1 + fwidth(vAcross) * 1.2, across);
    float glow = exp(-across * across * 9.0) - 0.0001;
    // Parcels on their way up: sparse when idle, one after the other while a page is built
    float run = fract(vHigh * 1.6 - uFlow * 0.42 + vSeed * 7.0);
    float parcel = pow(run, 9.0) * (0.55 + 0.45 * uWork);
    float second = pow(fract(run + 0.45), 9.0) * uWork;
    // The click, on its way down
    float call = exp(-pow((vHigh - uCall) * 11.0, 2.0)) * step(-0.05, uCall) * step(uCall, 1.05);
    float bright = max(max(parcel, second), call * 1.25);
    float alpha = (thread * (0.24 + bright) + glow * bright * 0.55) * uAlpha;
    vec3 color = mix(uLight, vec3(1.0), min(0.65, bright * thread * 0.6));
    gl_FragColor = vec4(color * alpha, min(alpha, 1.0));
  }
`;

const instanced = (shape: BufferGeometry, attributes: Record<string, [Float32Array, number]>, count: number) => {
  const geometry = new InstancedBufferGeometry();
  geometry.index = shape.index;
  geometry.setAttribute('position', shape.getAttribute('position'));
  geometry.setAttribute('normal', shape.getAttribute('normal'));
  for (const [name, [values, size]] of Object.entries(attributes)) {
    geometry.setAttribute(name, new InstancedBufferAttribute(values, size));
  }
  geometry.instanceCount = count;
  return geometry;
};

/**
 * Builds the room. `slab` is the shape of a sheet; the floor has the same one.
 * `keep` remembers what has to be freed again.
 */
export function createServers(
  pace: Pace,
  slab: { geometry: BufferGeometry; edge: ShaderMaterial; half: { x: number; y: number }; radius: number },
  detail: number,
  keep: <T extends { dispose(): void }>(item: T) => T
) {
  const group = new Group();
  const see = { transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false } as const;

  const surface = document.createElement('canvas');
  const scale = Math.round(280 * detail);
  surface.width = Math.round(slab.half.x * 2 * scale);
  surface.height = Math.round(slab.half.y * 2 * scale);
  const c = surface.getContext('2d');
  if (c) drawFloor(c, scale, slab.half);
  const map = keep(new CanvasTexture(surface));
  map.anisotropy = 4;

  const floor = keep(
    new ShaderMaterial({
      ...see,
      vertexShader: floorVertex,
      fragmentShader: floorFragment,
      uniforms: { ...pace, uMap: { value: map }, uHalf: { value: slab.half }, uRadius: { value: slab.radius } },
    })
  );
  const ground = new Mesh(slab.geometry, [floor, slab.edge]);
  ground.renderOrder = -60;

  const cube = new BoxGeometry(1, 1, 1);
  cube.translate(0, 0, 0.5);
  const boxGeometry = keep(
    instanced(
      cube,
      {
        place: [new Float32Array(boxes.flatMap((b) => [b.x, b.y, b.z, b.seed])), 4],
        size: [new Float32Array(boxes.flatMap((b) => [b.w, b.d, b.h, b.kind])), 4],
      },
      boxes.length
    )
  );
  const boxMaterial = keep(new ShaderMaterial({ vertexShader: boxVertex, fragmentShader: boxFragment, uniforms: pace }));
  const machines = new Mesh(boxGeometry, boxMaterial);

  const round = new CylinderGeometry(1, 1, 1, 40, 1);
  round.rotateX(Math.PI / 2);
  round.translate(0, 0, 0.5);
  const discGeometry = keep(instanced(round, { place: [new Float32Array(discs.flat()), 4] }, discs.length));
  const discMaterial = keep(new ShaderMaterial({ vertexShader: discVertex, fragmentShader: discFragment, uniforms: pace }));
  const databases = new Mesh(discGeometry, discMaterial);

  for (const mesh of [machines, databases]) {
    mesh.frustumCulled = false;
    mesh.renderOrder = -50;
    // Drawn with everything see-through, so the order stays: floor, machines, sheets
    mesh.material.transparent = true;
    mesh.material.depthTest = mesh.material.depthWrite = true;
  }
  group.add(ground, machines, databases);

  const strip = new PlaneGeometry(1, 1);
  strip.translate(0, 0.5, 0);
  const cableGeometry = keep(
    instanced(strip, { foot: [new Float32Array(risers.flatMap(([x, y], i) => [x, y, (i * 0.377 + 0.05) % 1])), 3] }, risers.length)
  );
  const range = { uTop: { value: 1 }, uBottom: { value: 0 } };
  /** The stretch of cable below a sheet. Each one is drawn right before its sheet, which then covers what's behind it. */
  const addCables = (order: number) => {
    const uniforms = { ...pace, ...range, uFrom: { value: 0 }, uTo: { value: 1 }, uAlpha: { value: 1 } };
    const material = keep(new ShaderMaterial({ ...see, vertexShader: cableVertex, fragmentShader: cableFragment, uniforms }));
    // Only the lowest stretch can disappear behind a machine
    material.depthTest = order < 0;
    const mesh = new Mesh(cableGeometry, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    return { mesh, uniforms };
  };

  return { group, range, addCables };
}
