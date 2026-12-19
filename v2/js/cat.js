import { polygonizeSDF, computeNormals, barycentricFor } from "./marching.js";

function sdSphere(px, py, pz, cx, cy, cz, r) {
  return Math.hypot(px - cx, py - cy, pz - cz) - r;
}

function sdEllipsoid(px, py, pz, cx, cy, cz, rx, ry, rz) {
  const x = (px - cx) / rx;
  const y = (py - cy) / ry;
  const z = (pz - cz) / rz;
  const k0 = Math.hypot(x, y, z);
  const k1 = Math.hypot(x / rx, y / ry, z / rz);
  return k0 * (k0 - 1) / Math.max(k1, 1e-5);
}

function sdCapsule(px, py, pz, ax, ay, az, bx, by, bz, r) {
  const pax = px - ax, pay = py - ay, paz = pz - az;
  const bax = bx - ax, bay = by - ay, baz = bz - az;
  const h = Math.min(1, Math.max(0, (pax * bax + pay * bay + paz * baz) / (bax * bax + bay * bay + baz * baz)));
  return Math.hypot(pax - bax * h, pay - bay * h, paz - baz * h) - r;
}

function smin(a, b, k) {
  const h = Math.min(1, Math.max(0, 0.5 + 0.5 * (b - a) / k));
  return b * (1 - h) + a * h - k * h * (1 - h);
}

function sdConeY(px, py, pz, h, r) {
  const q = Math.hypot(px, pz);
  const hyp = Math.hypot(h, r);
  return Math.max(-py, Math.max(q * (h / hyp) - py * (r / hyp), py - h));
}

function rotateY(x, z, a) {
  const c = Math.cos(a), s = Math.sin(a);
  return [x * c - z * s, x * s + z * c];
}

function rotateX(y, z, a) {
  const c = Math.cos(a), s = Math.sin(a);
  return [y * c - z * s, y * s + z * c];
}

function sdEar(px, py, pz, side) {
  let x = px - side * 0.10;
  let y = py - 1.34;
  let z = pz - 0.16;
  [x, z] = rotateY(x, z, side * 0.34);
  [y, z] = rotateX(y, z, -0.20);
  return sdConeY(x * 1.35, y, z * 2.7, 0.36, 0.072);
}

function tailPoint(t) {
  const y = 0.34 + t * 0.98;
  const z = -0.42 - 0.08 * Math.sin(t * Math.PI) + Math.max(0, t - 0.70) * 0.62;
  const x = 0.02 + 0.18 * Math.sin(t * Math.PI * 1.2);
  return [x, y, z];
}

export function catSDF(px, py, pz) {
  // Compact sitting haunches.
  let d = sdEllipsoid(px, py, pz, 0.0, 0.28, -0.06, 0.42, 0.26, 0.38);

  // Arched torso, narrower than the base.
  d = smin(d, sdEllipsoid(px, py, pz, 0.0, 0.60, 0.00, 0.26, 0.38, 0.24), 0.09);
  d = smin(d, sdEllipsoid(px, py, pz, 0.0, 0.88, 0.10, 0.20, 0.24, 0.18), 0.08);

  // Neck and refined head, slightly turned toward camera.
  d = smin(d, sdCapsule(px, py, pz, 0.00, 0.96, 0.10, 0.04, 1.14, 0.20, 0.105), 0.06);
  d = smin(d, sdEllipsoid(px, py, pz, 0.045, 1.22, 0.22, 0.175, 0.155, 0.168), 0.05);
  d = smin(d, sdEllipsoid(px, py, pz, 0.05, 1.16, 0.26, 0.15, 0.10, 0.14), 0.045);

  // Snout and nose closer to the glass.
  d = smin(d, sdEllipsoid(px, py, pz, 0.055, 1.145, 0.38, 0.072, 0.055, 0.095), 0.028);
  d = smin(d, sdSphere(px, py, pz, 0.058, 1.152, 0.468, 0.028), 0.016);

  d = smin(d, sdEar(px, py, pz, -1), 0.022);
  d = smin(d, sdEar(px, py, pz, 1), 0.022);

  // Front legs. Right paw reaches closer to the glass.
  d = smin(d, sdCapsule(px, py, pz, -0.10, 0.80, 0.14, -0.11, 0.08, 0.22, 0.048), 0.05);
  d = smin(d, sdCapsule(px, py, pz, 0.11, 0.80, 0.15, 0.145, 0.08, 0.40, 0.046), 0.05);
  d = smin(d, sdEllipsoid(px, py, pz, -0.11, 0.055, 0.24, 0.062, 0.038, 0.085), 0.04);
  d = smin(d, sdEllipsoid(px, py, pz, 0.15, 0.055, 0.42, 0.060, 0.036, 0.095), 0.04);

  // Folded hind legs.
  d = smin(d, sdEllipsoid(px, py, pz, -0.26, 0.15, 0.08, 0.13, 0.11, 0.17), 0.06);
  d = smin(d, sdEllipsoid(px, py, pz, 0.26, 0.15, 0.06, 0.13, 0.11, 0.17), 0.06);
  d = smin(d, sdEllipsoid(px, py, pz, -0.28, 0.055, 0.20, 0.072, 0.038, 0.095), 0.03);
  d = smin(d, sdEllipsoid(px, py, pz, 0.28, 0.055, 0.18, 0.072, 0.038, 0.095), 0.03);

  const steps = 10;
  let prev = tailPoint(0);
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const next = tailPoint(t);
    const r = 0.042 * (1 - t * 0.48);
    d = smin(d, sdCapsule(px, py, pz, prev[0], prev[1], prev[2], next[0], next[1], next[2], r), 0.028);
    prev = next;
  }

  return d;
}

export const EYE_LOCAL = [
  { x: -0.028, y: 1.235, z: 0.368 },
  { x: 0.118, y: 1.232, z: 0.360 },
];

export function buildCatGeometry(THREE, resolution) {
  const bounds = {
    min: [-1.05, -0.08, -0.95],
    max: [1.05, 1.78, 0.85],
  };
  const positions = polygonizeSDF(catSDF, bounds, resolution);
  const normals = computeNormals(positions, catSDF);
  const barycentric = barycentricFor(positions);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute("barycentric", new THREE.BufferAttribute(barycentric, 3));
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}
