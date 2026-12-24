import {
  BufferAttribute,
  BufferGeometry,
  Group,
  LinearSRGBColorSpace,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Quaternion,
  Scene as ThreeScene,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  WebGLRenderer,
} from 'three';

import { approach, clamp, type Scene, type SceneContext } from '../types';
import { landPoints } from './land';

export interface GlobeScene extends Scene {
  /** Turns the globe by a drag distance in pixels */
  drag(dx: number, dy: number): void;
  setHeld(held: boolean): void;
  /** Moves the pin; the globe then turns to it */
  setPlace(place: Place): void;
}

type Place = { latitude: number; longitude: number };

const rad = Math.PI / 180;

/** Longitude 0 faces the viewer, east is to the right. */
function toVector(latitude: number, longitude: number) {
  const lat = latitude * rad;
  const lon = longitude * rad;
  return new Vector3(Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon));
}

/** The direction of the sun right now, good to about a degree. */
export function sunDirection(date = new Date()) {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  const day = (date.getTime() - start) / 86_400_000;
  const declination = -23.44 * Math.cos(((2 * Math.PI) / 365.24) * (day + 10));
  const b = (2 * Math.PI * (day - 81)) / 364;
  const equationOfTime = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
  const hours = date.getUTCHours() + date.getUTCMinutes() / 60 + equationOfTime / 60;
  return toVector(declination, -15 * (hours - 12));
}

function landPositions() {
  return new Float32Array(
    landPoints().flatMap(({ latitude, longitude }) => toVector(latitude / rad, longitude / rad).toArray())
  );
}

const dotVertex = /* glsl */ `
  uniform float uSize;
  uniform vec3 uSun;
  varying float vDay;
  varying float vFacing;
  void main() {
    vec4 eye = modelViewMatrix * vec4(position, 1.0);
    vFacing = dot(normalize(normalMatrix * position), normalize(-eye.xyz));
    vDay = smoothstep(-0.12, 0.2, dot(position, uSun));
    gl_PointSize = uSize * (0.62 + 0.38 * vFacing);
    gl_Position = projectionMatrix * eye;
  }
`;

const dotFragment = /* glsl */ `
  varying float vDay;
  varying float vFacing;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float dot = 1.0 - smoothstep(0.34, 0.5, d);
    float alpha = dot * smoothstep(0.02, 0.4, vFacing) * mix(0.26, 0.95, vDay);
    vec3 color = mix(vec3(0.66, 0.72, 0.5), vec3(0.93, 0.93, 0.92), vDay);
    gl_FragColor = vec4(color * alpha, alpha);
  }
`;

const bodyVertex = /* glsl */ `
  varying vec3 vNormalV;
  varying vec3 vToEye;
  varying vec3 vEarth;
  void main() {
    vec4 eye = modelViewMatrix * vec4(position, 1.0);
    vNormalV = normalMatrix * normal;
    vToEye = -eye.xyz;
    vEarth = position;
    gl_Position = projectionMatrix * eye;
  }
`;

const bodyFragment = /* glsl */ `
  uniform vec3 uSun;
  varying vec3 vNormalV;
  varying vec3 vToEye;
  varying vec3 vEarth;
  void main() {
    float facing = clamp(dot(normalize(vNormalV), normalize(vToEye)), 0.0, 1.0);
    float day = smoothstep(-0.25, 0.7, dot(normalize(vEarth), uSun));
    vec3 color = mix(vec3(0.05, 0.05, 0.063), vec3(0.105, 0.108, 0.118), day);
    color += vec3(0.784, 0.961, 0.376) * pow(1.0 - facing, 3.2) * mix(0.1, 0.42, day);
    float alpha = smoothstep(0.0, 0.16, facing);
    gl_FragColor = vec4(color * alpha, alpha);
  }
`;

const pinFragment = /* glsl */ `
  uniform float uTime;
  uniform float uFacing;
  varying vec2 vUv;
  const vec3 lime = vec3(0.784, 0.961, 0.376);
  void main() {
    float d = length(vUv - 0.5) * 2.0;
    float soft = fwidth(d) * 1.2;
    float core = 1.0 - smoothstep(0.13, 0.13 + soft, d);
    float halo = (1.0 - smoothstep(0.0, 0.42, d)) * 0.35;
    float rings = 0.0;
    for (int i = 0; i < 2; i++) {
      float t = fract(uTime * 0.32 + float(i) * 0.5);
      rings += (1.0 - smoothstep(0.0, 0.045, abs(d - 0.16 - t * 0.8))) * (1.0 - t) * 0.85;
    }
    float alpha = clamp(core + halo + rings, 0.0, 1.0) * smoothstep(0.0, 0.3, uFacing);
    gl_FragColor = vec4(lime * alpha, alpha);
  }
`;

export async function createGlobe(
  { canvas, still }: SceneContext,
  start: Place
): Promise<GlobeScene> {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.outputColorSpace = LinearSRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

  const three = new ThreeScene();
  const camera = new PerspectiveCamera(24, 1, 0.1, 20);
  camera.position.z = 5.4;

  const pitchGroup = new Group();
  const earth = new Group();
  pitchGroup.add(earth);
  three.add(pitchGroup);

  const flat = { transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false } as const;
  const sun = { value: sunDirection() };

  const bodyGeometry = new SphereGeometry(0.994, 64, 48);
  const bodyMaterial = new ShaderMaterial({
    ...flat,
    vertexShader: bodyVertex,
    fragmentShader: bodyFragment,
    uniforms: { uSun: sun },
  });
  earth.add(new Mesh(bodyGeometry, bodyMaterial));

  const dotGeometry = new BufferGeometry();
  dotGeometry.setAttribute('position', new BufferAttribute(landPositions(), 3));
  const dotMaterial = new ShaderMaterial({
    ...flat,
    vertexShader: dotVertex,
    fragmentShader: dotFragment,
    uniforms: { uSun: sun, uSize: { value: 4 } },
  });
  const dots = new Points(dotGeometry, dotMaterial);
  dots.renderOrder = 1;
  earth.add(dots);

  const pinGeometry = new PlaneGeometry(0.34, 0.34);
  const pinMaterial = new ShaderMaterial({
    ...flat,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: pinFragment,
    uniforms: { uTime: { value: 0.6 }, uFacing: { value: 1 } },
  });
  const pin = new Mesh(pinGeometry, pinMaterial);
  pin.renderOrder = 2;
  earth.add(pin);

  const at = new Vector3();
  const home = { yaw: 0, pitch: 0 };
  function setPlace({ latitude, longitude }: Place) {
    at.copy(toVector(latitude, longitude));
    pin.position.copy(at).multiplyScalar(1.004);
    pin.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), at));
    // Turned so the pin faces the viewer
    home.yaw = -longitude * rad;
    home.pitch = clamp(latitude * rad * 0.82, -0.9, 0.9);
  }
  setPlace(start);

  // It swings in from the west the first time
  const view = { yaw: home.yaw + (still ? 0 : 1.9), pitch: home.pitch * (still ? 1 : 0.3) };
  const speed = { yaw: 0, pitch: 0 };
  let held = false;
  let rest = 10;
  let sinceSun = 0;
  const facing = new Vector3();

  const scene: GlobeScene = {
    drag(dx, dy) {
      view.yaw += dx * 0.0065;
      view.pitch = clamp(view.pitch + dy * 0.0065, -1.25, 1.25);
      speed.yaw = dx * 0.0065 * 60;
      speed.pitch = dy * 0.0065 * 60;
      rest = 0;
    },

    setHeld(value) {
      held = value;
      rest = 0;
    },

    setPlace(place) {
      setPlace(place);
      if (still) {
        Object.assign(view, home);
        scene.frame(0, 0);
      }
    },

    resize(width, height, pixelRatio) {
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      const pixelsPerUnit = (height * pixelRatio) / (2 * 4.4 * Math.tan(12 * rad));
      dotMaterial.uniforms.uSize.value = Math.max(1.6, pixelsPerUnit * 0.0185);
      scene.frame(0, 0);
    },

    frame(delta, elapsed) {
      if (!held) {
        rest += delta;
        view.yaw += speed.yaw * delta;
        view.pitch = clamp(view.pitch + speed.pitch * delta, -1.25, 1.25);
        speed.yaw = approach(speed.yaw, 0, 3, delta);
        speed.pitch = approach(speed.pitch, 0, 3, delta);
        if (rest > 1.6 && delta > 0) {
          // Come back the short way round, then sway gently around home
          const sway = still ? 0 : Math.sin(elapsed * 0.35) * 0.16;
          const turn = Math.PI * 2;
          const goal = home.yaw + sway;
          const nearest = goal + Math.round((view.yaw - goal) / turn) * turn;
          view.yaw = approach(view.yaw, nearest, 1.5, delta);
          view.pitch = approach(view.pitch, home.pitch, 1.5, delta);
        }
      }
      sinceSun += delta;
      if (sinceSun > 60) {
        sun.value.copy(sunDirection());
        sinceSun = 0;
      }

      earth.rotation.y = view.yaw;
      pitchGroup.rotation.x = view.pitch;
      three.updateMatrixWorld();
      facing.copy(at).transformDirection(earth.matrixWorld);
      pinMaterial.uniforms.uFacing.value = facing.z;
      if (!still) pinMaterial.uniforms.uTime.value = elapsed + 0.6;
      renderer.render(three, camera);
    },

    dispose() {
      for (const item of [bodyGeometry, bodyMaterial, dotGeometry, dotMaterial, pinGeometry, pinMaterial]) {
        item.dispose();
      }
      renderer.dispose();
    },
  };
  // Otherwise the first frame waits for the shaders, and the whole page with it
  await renderer.compileAsync(three, camera);
  return scene;
}
