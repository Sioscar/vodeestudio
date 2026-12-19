import * as THREE from "three";
import { buildCatGeometry, EYE_LOCAL } from "./cat.js";
import { createAsciiAtlas, createCollageTexture } from "./textures.js";
import {
  catVertex,
  catFragment,
  eyeFragment,
  quadVertex,
  frostFragment,
  asciiFragment,
  crtFragment,
  copyFragment,
  mixFragment,
} from "./shaders.js";

const BEAT_COUNT = 5;
const LABELS = ["", "CODE / WEB", "DESIGN / VISUAL", "3D / MAKING", ""];

const canvas = document.getElementById("stage");
const heroEl = document.getElementById("hero");
const labelEl = document.getElementById("label");
const linksEl = document.getElementById("links");
const dots = [...document.querySelectorAll("#dots button")];
const track = document.getElementById("track");

const isMobile = matchMedia("(max-width: 768px), (pointer: coarse)").matches;
const meshRes = isMobile ? 52 : 72;
const maxDpr = Math.min(window.devicePixelRatio || 1, 2);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: !isMobile,
  alpha: false,
  powerPreference: "high-performance",
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(maxDpr);
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.debug.checkShaderErrors = true;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf4f4f2);

const camera = new THREE.PerspectiveCamera(32, window.innerWidth / window.innerHeight, 0.1, 20);
camera.position.set(0.78, 0.62, 3.95);

const catGroup = new THREE.Group();
scene.add(catGroup);

const geometry = buildCatGeometry(THREE, meshRes);
geometry.computeBoundingBox();
const box = geometry.boundingBox;
const center = new THREE.Vector3();
box.getCenter(center);
geometry.translate(-center.x, -box.min.y, -center.z);

const catMat = new THREE.ShaderMaterial({
  uniforms: {
    uTime: { value: 0 },
    uBeat: { value: 0 },
    uBlink: { value: 0 },
    uCollage: { value: null },
    uLightDir: { value: new THREE.Vector3(0.35, 0.72, 0.58) },
    uRimColor: { value: new THREE.Color(0.55, 0.62, 0.78) },
  },
  vertexShader: catVertex,
  fragmentShader: catFragment,
  side: THREE.DoubleSide,
});

const cat = new THREE.Mesh(geometry, catMat);
catGroup.add(cat);

const eyeGeo = new THREE.SphereGeometry(0.028, 16, 12);
const eyeMat = new THREE.ShaderMaterial({
  uniforms: {
    uTime: { value: 0 },
    uBeat: { value: 0 },
    uBlink: { value: 0 },
  },
  vertexShader: catVertex.replace("attribute vec3 barycentric;", "attribute vec3 barycentric;").replace(
    "vBary = barycentric;",
    "vBary = vec3(1.0, 0.0, 0.0);"
  ),
  fragmentShader: eyeFragment,
  side: THREE.DoubleSide,
});
eyeGeo.setAttribute(
  "barycentric",
  new THREE.BufferAttribute(new Float32Array(eyeGeo.attributes.position.count * 3).fill(0), 3)
);

const eyes = EYE_LOCAL.map((p) => {
  const mesh = new THREE.Mesh(eyeGeo, eyeMat);
  mesh.position.set(p.x - center.x, p.y - box.min.y, p.z - center.z);
  catGroup.add(mesh);
  return mesh;
});

catGroup.rotation.y = -0.55;
catGroup.position.y = -0.70;
if (window.innerWidth < 768) catGroup.scale.setScalar(0.86);

const collage = createCollageTexture(THREE);
catMat.uniforms.uCollage.value = collage;
const asciiAtlas = createAsciiAtlas(THREE);

function makeRT(w, h, depth) {
  const rt = new THREE.WebGLRenderTarget(w, h, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    type: THREE.UnsignedByteType,
    depthBuffer: true,
  });
  if (depth) {
    rt.depthTexture = new THREE.DepthTexture(w, h);
    rt.depthTexture.type = THREE.UnsignedIntType;
  }
  return rt;
}

let width = 1;
let height = 1;
let sceneRT, frostRT, asciiRT, crtRT, copyRT, landRT;

function resizeTargets() {
  const dpr = renderer.getPixelRatio();
  width = Math.max(1, Math.floor(window.innerWidth * dpr));
  height = Math.max(1, Math.floor(window.innerHeight * dpr));
  [sceneRT, frostRT, asciiRT, crtRT, copyRT, landRT].forEach((rt) => rt && rt.dispose());
  sceneRT = makeRT(width, height, true);
  frostRT = makeRT(width, height, false);
  asciiRT = makeRT(width, height, false);
  crtRT = makeRT(width, height, false);
  copyRT = makeRT(width, height, false);
  landRT = makeRT(width, height, false);
}

resizeTargets();

const quadScene = new THREE.Scene();
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quadGeo = new THREE.PlaneGeometry(2, 2);

function makePass(fragment, uniforms) {
  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: quadVertex,
    fragmentShader: fragment,
    depthTest: false,
    depthWrite: false,
  });
}

const frostMat = makePass(frostFragment, {
  tColor: { value: null },
  tDepth: { value: null },
  uResolution: { value: new THREE.Vector2(width, height) },
  uTime: { value: 0 },
  uNear: { value: camera.near },
  uFar: { value: camera.far },
  uPierce: { value: 0 },
  uMaxBlur: { value: isMobile ? 22 : 34 },
});

const asciiMat = makePass(asciiFragment, {
  tColor: { value: null },
  tAscii: { value: asciiAtlas },
  uResolution: { value: new THREE.Vector2(width, height) },
  uTime: { value: 0 },
  uMouse: { value: new THREE.Vector2(0.5, 0.5) },
  uCell: { value: isMobile ? 13 : 14 },
  uCols: { value: asciiAtlas.userData.cols },
  uRows: { value: asciiAtlas.userData.rows },
  uCount: { value: asciiAtlas.userData.count },
});

const crtMat = makePass(crtFragment, {
  tColor: { value: null },
  uResolution: { value: new THREE.Vector2(width, height) },
  uTime: { value: 0 },
  uGlitch: { value: 0 },
});

const copyMat = makePass(copyFragment, {
  tColor: { value: null },
  uTime: { value: 0 },
  uVignette: { value: 0.35 },
});

const mixMat = makePass(mixFragment, {
  tA: { value: null },
  tB: { value: null },
  tC: { value: null },
  tD: { value: null },
  tE: { value: null },
  uBeat: { value: 0 },
});

const quad = new THREE.Mesh(quadGeo, frostMat);
quadScene.add(quad);

function renderPass(material, target) {
  quad.material = material;
  renderer.setRenderTarget(target);
  renderer.render(quadScene, quadCam);
}

const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
window.addEventListener("pointermove", (e) => {
  pointer.tx = e.clientX / window.innerWidth;
  pointer.ty = 1 - e.clientY / window.innerHeight;
}, { passive: true });

let targetProgress = 0;
let smoothProgress = 0;

function readScroll() {
  const max = Math.max(1, track.scrollHeight - window.innerHeight);
  const y = window.scrollY || document.documentElement.scrollTop;
  targetProgress = THREE.MathUtils.clamp(y / max, 0, 1) * (BEAT_COUNT - 1);
}

window.addEventListener("scroll", readScroll, { passive: true });
readScroll();

dots.forEach((btn) => {
  btn.addEventListener("click", () => {
    const beat = Number(btn.dataset.beat);
    const max = Math.max(1, track.scrollHeight - window.innerHeight);
    const top = (beat / (BEAT_COUNT - 1)) * max;
    window.scrollTo({ top, behavior: "smooth" });
  });
});

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.fov = camera.aspect < 0.8 ? 38 : 32;
  camera.updateProjectionMatrix();
  catGroup.scale.setScalar(camera.aspect < 0.8 ? 0.86 : 1);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  resizeTargets();
  frostMat.uniforms.uResolution.value.set(width, height);
  asciiMat.uniforms.uResolution.value.set(width, height);
  crtMat.uniforms.uResolution.value.set(width, height);
  asciiMat.uniforms.uCell.value = (isMobile ? 13 : 14) * renderer.getPixelRatio();
}
window.addEventListener("resize", onResize);
onResize();

function blinkAmount(t) {
  const cycle = t % 4.6;
  if (cycle > 4.28 && cycle < 4.46) {
    const u = (cycle - 4.28) / 0.18;
    return u < 0.5 ? u * 2 : (1 - u) * 2;
  }
  return 0;
}

function updateOverlay(beat) {
  const heroFade = 1 - THREE.MathUtils.smoothstep(beat, 0.05, 0.55);
  heroEl.style.opacity = String(heroFade);
  heroEl.style.visibility = heroFade < 0.02 ? "hidden" : "visible";

  const nearest = Math.round(beat);
  document.body.dataset.beat = String(nearest);
  dots.forEach((btn, i) => {
    if (i === nearest) btn.setAttribute("aria-current", "true");
    else btn.removeAttribute("aria-current");
  });

  const label = LABELS[nearest] || "";
  if (label && Math.abs(beat - nearest) < 0.38) {
    labelEl.hidden = false;
    labelEl.textContent = label;
    labelEl.style.opacity = String(1 - Math.abs(beat - nearest) / 0.38);
  } else {
    labelEl.hidden = true;
  }

  const showLinks = beat > 3.55;
  linksEl.hidden = !showLinks;
  linksEl.style.opacity = String(THREE.MathUtils.clamp((beat - 3.55) / 0.35, 0, 1));
}

const clockStart = performance.now();
const bgWhite = new THREE.Color(0xf4f4f2);
const bgDark = new THREE.Color(0x050507);

function frame() {
  const t = (performance.now() - clockStart) / 1000;
  readScroll();
  smoothProgress += (targetProgress - smoothProgress) * 0.085;
  const beat = smoothProgress;

  pointer.x += (pointer.tx - pointer.x) * 0.12;
  pointer.y += (pointer.ty - pointer.y) * 0.12;

  const pierce = THREE.MathUtils.clamp(beat / 1.0, 0, 1);
  const breath = Math.sin(t * 0.65);
  camera.position.x = 0.78 + Math.sin(t * 0.17) * 0.035 + (pointer.x - 0.5) * 0.08;
  camera.position.y = 0.62 + breath * 0.018;
  camera.position.z = 3.95 - pierce * 0.62 + Math.sin(t * 0.4) * 0.02;
  camera.lookAt(0.0, 0.12, 0.02);

  catGroup.rotation.y = -0.55 + Math.sin(t * 0.13) * 0.025;
  catGroup.position.y = -0.70 + breath * 0.008;

  const blink = blinkAmount(t);
  eyes.forEach((eye) => {
    eye.scale.set(1, Math.max(0.08, 1 - blink), 1);
  });

  const bgMix = THREE.MathUtils.smoothstep(beat, 0.15, 0.95);
  scene.background.copy(bgWhite).lerp(bgDark, bgMix);

  catMat.uniforms.uTime.value = t;
  catMat.uniforms.uBeat.value = beat;
  catMat.uniforms.uBlink.value = blink;
  catMat.uniforms.uLightDir.value.set(
    0.28 + Math.sin(t * 0.3) * 0.08,
    0.7 + breath * 0.05,
    0.62
  );
  eyeMat.uniforms.uTime.value = t;
  eyeMat.uniforms.uBeat.value = beat;
  eyeMat.uniforms.uBlink.value = blink;

  renderer.setRenderTarget(sceneRT);
  renderer.render(scene, camera);

  frostMat.uniforms.tColor.value = sceneRT.texture;
  frostMat.uniforms.tDepth.value = sceneRT.depthTexture;
  frostMat.uniforms.uTime.value = t;
  frostMat.uniforms.uPierce.value = pierce;
  renderPass(frostMat, frostRT);

  asciiMat.uniforms.tColor.value = sceneRT.texture;
  asciiMat.uniforms.uTime.value = t;
  asciiMat.uniforms.uMouse.value.set(pointer.x, pointer.y);
  renderPass(asciiMat, asciiRT);

  const glitchPulse = Math.pow(Math.max(0, Math.sin(t * 1.7)), 12.0);
  crtMat.uniforms.tColor.value = sceneRT.texture;
  crtMat.uniforms.uTime.value = t;
  crtMat.uniforms.uGlitch.value = 0.18 + glitchPulse * 0.82;
  renderPass(crtMat, crtRT);

  copyMat.uniforms.tColor.value = sceneRT.texture;
  copyMat.uniforms.uTime.value = t;
  copyMat.uniforms.uVignette.value = 0.28;
  renderPass(copyMat, copyRT);

  copyMat.uniforms.uVignette.value = 0.55;
  renderPass(copyMat, landRT);

  mixMat.uniforms.tA.value = frostRT.texture;
  mixMat.uniforms.tB.value = asciiRT.texture;
  mixMat.uniforms.tC.value = crtRT.texture;
  mixMat.uniforms.tD.value = copyRT.texture;
  mixMat.uniforms.tE.value = landRT.texture;
  mixMat.uniforms.uBeat.value = beat;
  renderPass(mixMat, null);

  updateOverlay(beat);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

window.__VODEE_V2__ = {
  getBeat: () => smoothProgress,
  setBeat: (b) => {
    const max = Math.max(1, track.scrollHeight - window.innerHeight);
    window.scrollTo(0, (b / (BEAT_COUNT - 1)) * max);
    targetProgress = b;
    smoothProgress = b;
  },
};
