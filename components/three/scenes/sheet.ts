import { ExtrudeGeometry, ShaderMaterial, Shape, Vector2, Vector3, Vector4, type IUniform, type Texture } from 'three';

import { SHEET, type Design } from './designs/kit';

// One sheet of the stack: a thin rounded plate with a print on it. It knows two
// designs at a time, A and B, and turns from one into the other tile by tile.

export const WIDTH = 4.8;
export const UNIT = WIDTH / SHEET.width;
export const HEIGHT = SHEET.height * UNIT;
export const RADIUS = 44 * UNIT;
const MARGIN = 20 * UNIT;
const THICKNESS = 0.044;

export const half = new Vector2(WIDTH / 2 - MARGIN, HEIGHT / 2 - MARGIN);

export function createPlate() {
  const { x: w, y: h } = half;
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
  return geometry;
}

const vertexShader = /* glsl */ `
  varying vec2 vPos;
  varying vec2 vUv2;
  varying float vDepth;
  varying vec3 vNormalV;
  varying vec3 vToEye;
  varying vec3 vNormalL;
  void main() {
    vPos = position.xy;
    // The prints are stored from the top row down
    vUv2 = position.xy / vec2(${WIDTH.toFixed(4)}, ${(-HEIGHT).toFixed(4)}) + 0.5;
    vDepth = position.z;
    vNormalL = normal;
    vNormalV = normalMatrix * normal;
    vec4 eye = modelViewMatrix * vec4(position, 1.0);
    vToEye = -eye.xyz;
    gl_Position = projectionMatrix * eye;
  }
`;

// How far the new design has come: it travels from the left edge to the right.
const front = /* glsl */ `
  float place(vec2 p) { return dot(p / vec2(${(half.x * 2).toFixed(4)}, ${(half.y * 2).toFixed(4)}) + 0.5, vec2(0.86, 0.14)); }
  float reach(float swap) { return swap * 1.36 - 0.06; }
`;

const faceShader = /* glsl */ `
  uniform sampler2D uArtA;
  uniform sampler2D uArtB;
  uniform vec4 uFaceA;
  uniform vec4 uFaceB;
  uniform vec4 uRimA;
  uniform vec4 uRimB;
  uniform vec3 uLightA;
  uniform vec3 uLightB;
  uniform float uShadeA;
  uniform float uShadeB;
  uniform float uSwap;
  uniform float uAlpha;
  uniform float uSlab;
  uniform float uPrint;
  uniform float uGlow;
  uniform float uGap;
  uniform vec2 uLamp;
  uniform vec2 uHalf;
  uniform float uRadius;
  #ifdef PAGE
    uniform sampler2D uPageA;
    uniform sampler2D uPageB;
    uniform float uFinish;
    uniform vec4 uClick;
  #endif
  varying vec2 vPos;
  varying vec2 vUv2;
  varying vec3 vNormalV;
  varying vec3 vToEye;
  ${front}
  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float plate(vec2 p) {
    vec2 q = abs(p) - uHalf + uRadius;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRadius;
  }
  void main() {
    vec4 art = texture2D(uArtA, vUv2);
    vec4 face = uFaceA;
    vec4 rimColor = uRimA;
    vec3 light = uLightA;
    float shade = uShadeA;
    #ifdef PAGE
      vec3 page = texture2D(uPageA, vUv2).rgb;
    #endif
    float flash = 0.0;
    if (uSwap > 0.0) {
      // Which of the two designs this tile shows
      vec2 tile = floor(vPos * 9.0);
      float since = reach(uSwap) - place((tile + 0.5) / 9.0) - hash(tile) * 0.2;
      float b = step(0.0, since);
      flash = b * exp(-since * 13.0) * (1.0 - uSwap * uSwap);
      art = mix(art, texture2D(uArtB, vUv2), b);
      face = mix(face, uFaceB, b);
      rimColor = mix(rimColor, uRimB, b);
      light = mix(light, uLightB, b);
      shade = mix(shade, uShadeB, b);
      #ifdef PAGE
        page = mix(page, texture2D(uPageB, vUv2).rgb, b);
      #endif
    }
    art *= uPrint;
    float fill = face.a;

    #ifdef PAGE
      face.rgb = mix(face.rgb, page, uFinish);
      fill = mix(fill, 1.0, uFinish);
      // A press on the button runs across the page as a ring
      float wave = length(vPos - uClick.xy) - uClick.z;
      float ripple = exp(-wave * wave * 26.0) * uClick.w;
    #endif

    // The sheet above keeps some light away, less so towards the edges facing the viewer
    float cover = smoothstep(0.55, -0.75, plate(vPos - vec2(0.62, 0.8) * uGap));
    float dim = 1.0 - shade * cover;

    float edge = plate(vPos);
    float fresnel = pow(1.0 - abs(dot(normalize(vNormalV), normalize(vToEye))), 2.0);
    float pool = exp(-dot(vPos - uLamp, vPos - uLamp) * 0.45);
    float dark = 1.0 - dot(face.rgb, vec3(0.3, 0.59, 0.11)) * fill;
    vec3 color = face.rgb * dim + fresnel * 0.08;
    color += light * pool * (0.05 + 0.09 * uGlow) * dark;

    float rim = 1.0 - smoothstep(0.0, fwidth(edge) * 1.6, abs(edge + 0.012));
    float lit = max(pool, uGlow);
    float rimAlpha = rim * min(1.0, rimColor.a + 0.5 * lit * dark);
    color = mix(color, mix(rimColor.rgb, light, dark * (0.45 + 0.55 * uGlow)), rimAlpha);
    fill = max(fill, rimAlpha) * uSlab;

    art.rgb *= mix(1.0, dim, 0.7);
    vec4 result = art + vec4(color * fill, fill) * (1.0 - art.a);
    #ifdef PAGE
      result.rgb += light * ripple * 0.5;
    #endif
    result.rgb += mix(light, vec3(1.0), 0.25) * flash * 0.75;
    result.a = max(result.a, flash * 0.75);
    gl_FragColor = result * uAlpha;
  }
`;

// The cut edge carries the light, the way edge-lit acrylic signs do. On paper it's simply the edge.
const edgeShader = /* glsl */ `
  uniform vec4 uEdgeA;
  uniform vec4 uEdgeB;
  uniform vec3 uLightA;
  uniform vec3 uLightB;
  uniform float uSwap;
  uniform float uAlpha;
  uniform float uSlab;
  uniform float uGlow;
  uniform vec2 uLamp;
  varying vec2 vPos;
  varying float vDepth;
  varying vec3 vNormalL;
  ${front}
  void main() {
    float since = reach(uSwap) - place(vPos) - 0.1;
    float b = uSwap > 0.0 ? smoothstep(0.0, 0.02, since) : 0.0;
    float flash = b * exp(-max(since, 0.0) * 9.0) * (1.0 - uSwap * uSwap);
    vec4 edge = mix(uEdgeA, uEdgeB, b);
    vec3 light = mix(uLightA, uLightB, b);
    float pool = exp(-dot(vPos - uLamp, vPos - uLamp) * 0.3);
    float lit = 0.26 + 0.74 * max(max(pool, uGlow), flash);
    float side = 0.72 + 0.28 * dot(vNormalL.xy, vec2(-0.35, -0.94));
    vec3 color = mix(light * lit, edge.rgb * side + light * 0.12 * lit, edge.a);
    float alpha = mix(lit, 1.0, edge.a) * uAlpha * uSlab;
    alpha *= smoothstep(0.0, 1.5, (vDepth + ${THICKNESS.toFixed(4)}) / fwidth(vDepth));
    gl_FragColor = vec4(mix(color / max(lit, 0.001), color, edge.a) * alpha, alpha);
  }
`;

const rgb = (hex: string) => new Vector3(...[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255));
const rgba = ([hex, opacity]: [string, number]) => {
  const { x, y, z } = rgb(hex);
  return new Vector4(x, y, z, opacity);
};

/** A design's colours, in the form the graphics card takes them */
export function inks(design: Design) {
  return {
    light: rgb(design.light),
    ink: rgb(design.ink),
    // For the numbers on the labels. On a sheet of the same colour they take the ink.
    accents: design.sheets.map(([sheet]) => {
      const accent = rgb(design.accent);
      return accent.distanceTo(rgb(sheet)) < 0.4 ? rgb(design.ink) : accent;
    }),
    tag: rgba([design.sheets[2][0], 0.86]),
    edge: rgba(design.edge),
    rim: rgba(design.rim),
    faces: design.sheets.map(rgba),
    // What lies above decides how much shade a sheet gets: paper blocks the light, film hardly does
    shades: design.sheets.map((_, i) => (design.sheets[i + 1]?.[1] ?? 0) * design.shade),
  };
}
export type Inks = ReturnType<typeof inks>;

export const see = { transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false } as const;

/** The two materials of a sheet. Side A is what it shows, side B is what it turns into. */
export function createSheetMaterials(lamp: Vector2, page: boolean) {
  const none: IUniform<Texture | null> = { value: null };
  const shared = {
    uLightA: { value: new Vector3() },
    uLightB: { value: new Vector3() },
    uSwap: { value: 0 },
    uAlpha: { value: 1 },
    uSlab: { value: 1 },
    uGlow: { value: 0 },
    uLamp: { value: lamp },
  };
  const uniforms = {
    ...shared,
    uArtA: { ...none },
    uArtB: { ...none },
    uPageA: { ...none },
    uPageB: { ...none },
    uFaceA: { value: new Vector4() },
    uFaceB: { value: new Vector4() },
    uRimA: { value: new Vector4() },
    uRimB: { value: new Vector4() },
    uEdgeA: { value: new Vector4() },
    uEdgeB: { value: new Vector4() },
    uShadeA: { value: 0 },
    uShadeB: { value: 0 },
    uPrint: { value: 1 },
    uGap: { value: 0 },
    uFinish: { value: 0 },
    uClick: { value: new Vector4() },
    uHalf: { value: half },
    uRadius: { value: RADIUS },
  };
  return {
    uniforms,
    face: new ShaderMaterial({ ...see, vertexShader, fragmentShader: faceShader, uniforms, defines: page ? { PAGE: '' } : {} }),
    edge: new ShaderMaterial({ ...see, vertexShader, fragmentShader: edgeShader, uniforms }),
  };
}
