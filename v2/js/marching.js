/** Marching tetrahedra isosurface extraction from a scalar SDF grid. */

const CORNERS = [
  [0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0],
  [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1],
];

const TETS = [
  [0, 1, 2, 6],
  [0, 2, 3, 6],
  [0, 3, 7, 6],
  [0, 7, 4, 6],
  [0, 4, 5, 6],
  [0, 5, 1, 6],
];

function lerpIso(iso, p0, p1, v0, v1) {
  const d = v1 - v0;
  const t = Math.abs(d) < 1e-8 ? 0.5 : (iso - v0) / d;
  const u = Math.min(1, Math.max(0, t));
  return [
    p0[0] + (p1[0] - p0[0]) * u,
    p0[1] + (p1[1] - p0[1]) * u,
    p0[2] + (p1[2] - p0[2]) * u,
  ];
}

function emitTri(out, a, b, c, flip) {
  if (flip) {
    out.push(a[0], a[1], a[2], c[0], c[1], c[2], b[0], b[1], b[2]);
  } else {
    out.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  }
}

function polygonizeTet(iso, pts, val, out) {
  let idx = 0;
  if (val[0] < iso) idx |= 1;
  if (val[1] < iso) idx |= 2;
  if (val[2] < iso) idx |= 4;
  if (val[3] < iso) idx |= 8;
  if (idx === 0 || idx === 15) return;

  const e = (a, b) => lerpIso(iso, pts[a], pts[b], val[a], val[b]);
  const quad = (a, b, c, d, flip) => {
    emitTri(out, a, b, c, flip);
    emitTri(out, a, c, d, flip);
  };

  switch (idx) {
    case 1: emitTri(out, e(0, 1), e(0, 2), e(0, 3), false); break;
    case 14: emitTri(out, e(0, 1), e(0, 2), e(0, 3), true); break;
    case 2: emitTri(out, e(1, 0), e(1, 3), e(1, 2), false); break;
    case 13: emitTri(out, e(1, 0), e(1, 3), e(1, 2), true); break;
    case 4: emitTri(out, e(2, 0), e(2, 1), e(2, 3), false); break;
    case 11: emitTri(out, e(2, 0), e(2, 1), e(2, 3), true); break;
    case 8: emitTri(out, e(3, 0), e(3, 2), e(3, 1), false); break;
    case 7: emitTri(out, e(3, 0), e(3, 2), e(3, 1), true); break;
    case 3: quad(e(0, 2), e(1, 2), e(1, 3), e(0, 3), false); break;
    case 12: quad(e(0, 2), e(1, 2), e(1, 3), e(0, 3), true); break;
    case 5: quad(e(0, 1), e(2, 1), e(2, 3), e(0, 3), false); break;
    case 10: quad(e(0, 1), e(2, 1), e(2, 3), e(0, 3), true); break;
    case 6: quad(e(1, 0), e(2, 0), e(2, 3), e(1, 3), false); break;
    case 9: quad(e(1, 0), e(2, 0), e(2, 3), e(1, 3), true); break;
    default: break;
  }
}

function orientPositions(positions, sdf) {
  const eps = 0.003;
  for (let i = 0; i < positions.length; i += 9) {
    const ax = positions[i], ay = positions[i + 1], az = positions[i + 2];
    const bx = positions[i + 3], by = positions[i + 4], bz = positions[i + 5];
    const cx = positions[i + 6], cy = positions[i + 7], cz = positions[i + 8];
    const ux = bx - ax, uy = by - ay, uz = bz - az;
    const vx = cx - ax, vy = cy - ay, vz = cz - az;
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    const mx = (ax + bx + cx) / 3;
    const my = (ay + by + cy) / 3;
    const mz = (az + bz + cz) / 3;
    const gx = sdf(mx + eps, my, mz) - sdf(mx - eps, my, mz);
    const gy = sdf(mx, my + eps, mz) - sdf(mx, my - eps, mz);
    const gz = sdf(mx, my, mz + eps) - sdf(mx, my, mz - eps);
    if (nx * gx + ny * gy + nz * gz < 0) {
      positions[i + 3] = cx; positions[i + 4] = cy; positions[i + 5] = cz;
      positions[i + 6] = bx; positions[i + 7] = by; positions[i + 8] = bz;
    }
  }
}

export function polygonizeSDF(sdf, bounds, resolution) {
  const nx = resolution;
  const ny = resolution;
  const nz = resolution;
  const [minX, minY, minZ] = bounds.min;
  const [maxX, maxY, maxZ] = bounds.max;
  const sx = (maxX - minX) / nx;
  const sy = (maxY - minY) / ny;
  const sz = (maxZ - minZ) / nz;

  const gx = nx + 1;
  const gy = ny + 1;
  const gz = nz + 1;
  const grid = new Float32Array(gx * gy * gz);

  const at = (x, y, z) => x + gx * (y + gy * z);

  for (let z = 0; z < gz; z++) {
    const pz = minZ + z * sz;
    for (let y = 0; y < gy; y++) {
      const py = minY + y * sy;
      for (let x = 0; x < gx; x++) {
        grid[at(x, y, z)] = sdf(minX + x * sx, py, pz);
      }
    }
  }

  const positions = [];
  const iso = 0;
  const cornerPos = new Array(8);
  const cornerVal = new Float32Array(8);

  for (let z = 0; z < nz; z++) {
    for (let y = 0; y < ny; y++) {
      for (let x = 0; x < nx; x++) {
        for (let c = 0; c < 8; c++) {
          const cx = x + CORNERS[c][0];
          const cy = y + CORNERS[c][1];
          const cz = z + CORNERS[c][2];
          cornerVal[c] = grid[at(cx, cy, cz)];
          cornerPos[c] = [minX + cx * sx, minY + cy * sy, minZ + cz * sz];
        }

        let allIn = true;
        let allOut = true;
        for (let c = 0; c < 8; c++) {
          if (cornerVal[c] < iso) allOut = false;
          else allIn = false;
        }
        if (allIn || allOut) continue;

        for (let t = 0; t < 6; t++) {
          const tet = TETS[t];
          const pts = [cornerPos[tet[0]], cornerPos[tet[1]], cornerPos[tet[2]], cornerPos[tet[3]]];
          const val = [cornerVal[tet[0]], cornerVal[tet[1]], cornerVal[tet[2]], cornerVal[tet[3]]];
          polygonizeTet(iso, pts, val, positions);
        }
      }
    }
  }

  const out = new Float32Array(positions);
  orientPositions(out, sdf);
  return out;
}

export function computeNormals(positions, sdf) {
  const normals = new Float32Array(positions.length);
  const eps = 0.0025;
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i];
    const y = positions[i + 1];
    const z = positions[i + 2];
    let nx = sdf(x + eps, y, z) - sdf(x - eps, y, z);
    let ny = sdf(x, y + eps, z) - sdf(x, y - eps, z);
    let nz = sdf(x, y, z + eps) - sdf(x, y, z - eps);
    const len = Math.hypot(nx, ny, nz) || 1;
    normals[i] = nx / len;
    normals[i + 1] = ny / len;
    normals[i + 2] = nz / len;
  }
  return normals;
}

export function barycentricFor(positions) {
  const bary = new Float32Array(positions.length);
  for (let i = 0; i < positions.length; i += 9) {
    bary[i] = 1; bary[i + 1] = 0; bary[i + 2] = 0;
    bary[i + 3] = 0; bary[i + 4] = 1; bary[i + 5] = 0;
    bary[i + 6] = 0; bary[i + 7] = 0; bary[i + 8] = 1;
  }
  return bary;
}
