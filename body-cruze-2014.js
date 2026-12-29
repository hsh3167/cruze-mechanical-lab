import {Mesh} from './engine-bay.js';
import {SCALE} from './chassis-r8.js';

// Parametric Class-A automotive exterior surface generator for the
// 2014 Chevrolet Cruze Sedan (GM J300 facelift, 4605 x 1790 x 1475 mm).
// Unified surface spine ensures flush panel fits, circular front & rear wheel arches,
// proud dual-port Chevrolet grille + bowtie, swept-back headlamps, and smooth bumpers.

const MM = SCALE.mmPerUnit; // 99.444444 mm per model unit
const Z_FRONT = 955 / MM;          // +9.60335
const Z_REAR = -27 - 965 / MM;     // -36.70391
const X_MAX = 1790 / 2 / MM;       // 9.00000
const Y_GROUND = -2.1 - 652.4 / MM / 2; // -5.3802235
const Y_TOP = Y_GROUND + 1475 / MM;     // +9.4521788

function clamp(v, lo, hi){ return Math.min(hi, Math.max(lo, v)); }

function evalSpline(x, pts){
  const n = pts.length;
  if(x <= pts[0][0]) return pts[0][1];
  if(x >= pts[n-1][0]) return pts[n-1][1];
  let i = 0;
  while(i < n - 2 && x > pts[i+1][0]) i++;
  const [x0, y0] = pts[i], [x1, y1] = pts[i+1];
  const h = x1 - x0;
  const t = (x - x0) / h;
  const d = [];
  for(let k = 0; k < n - 1; k++) d.push((pts[k+1][1] - pts[k][1]) / (pts[k+1][0] - pts[k][0]));
  const m = new Array(n);
  m[0] = d[0];
  m[n-1] = d[n-2];
  for(let k = 1; k < n - 1; k++){
    m[k] = d[k-1] * d[k] <= 0 ? 0 : (d[k-1] + d[k]) * 0.5;
  }
  const t2 = t * t, t3 = t2 * t;
  return (2*t3 - 3*t2 + 1)*y0 + (t3 - 2*t2 + t)*h*m[i] + (-2*t3 + 3*t2)*y1 + (t3 - t2)*h*m[i+1];
}

// Rising 2014 Cruze beltline (rear -> front)
const BELT_PTS = [
  [-36.50, 3.10], [-35.60, 3.68], [-33.00, 3.92], [-29.00, 3.84],
  [-26.55, 3.74], [-21.50, 3.52], [-16.40, 3.30], [-11.00, 3.06],
  [-5.90, 2.86],  [-2.50, 2.74],  [0.00, 2.64],   [3.50, 2.42],
  [6.40, 2.08],   [8.20, 1.76],   [9.05, 1.50]
];

const HOOD_CENTER_PTS = [
  [-4.95, 3.48], [-2.00, 3.32], [1.50, 3.12], [4.50, 2.90],
  [7.20, 2.48],  [8.55, 2.02],  [9.06, 1.68]
];

const ROOF_CENTER_PTS = [
  [-23.60, 8.80], [-20.50, 9.28], [-17.00, Y_TOP], [-14.00, 9.34], [-11.40, 8.94]
];

const ROOF_SIDE_Y_PTS = [
  [-23.60, 8.34], [-20.50, 8.80], [-17.00, 8.96], [-14.00, 8.84], [-11.40, 8.46]
];

const ROOF_HALF_W_PTS = [
  [-23.60, 6.08], [-20.50, 6.38], [-17.00, 6.50], [-14.00, 6.42], [-11.40, 6.18]
];

const TRUNK_CENTER_PTS = [
  [-36.02, 3.72], [-35.65, 3.92], [-34.00, 4.02], [-31.80, 4.14], [-30.10, 4.24]
];

// Sleek, uniform ground-clearance sill line (~180mm) so bumpers match rocker sills seamlessly!
const BOTTOM_PTS = [
  [-36.25, -2.85], [-34.00, -3.18], [-30.72, -3.46], [-23.20, -3.52],
  [-15.00, -3.52], [-4.20, -3.52],  [3.72, -3.44],   [7.60, -3.26],  [9.18, -3.02]
];

const HALF_W_PTS = [
  [Z_REAR, 2.50],  [-36.50, 4.85], [-35.80, 6.80], [-34.50, 7.98],
  [-32.00, 8.66],  [-29.00, 8.92], [-27.00, X_MAX], [-23.50, 8.94],
  [-16.40, 8.88],  [-10.00, 8.86], [-5.90, 8.88],   [-3.20, 8.94],
  [0.00, X_MAX],   [3.72, 8.88],   [6.40, 8.58],    [7.95, 7.92],
  [8.85, 6.75],    [9.34, 5.05],   [Z_FRONT, 2.50]
];

export const yBelt = z => evalSpline(z, BELT_PTS);
export const yBottom = z => evalSpline(z, BOTTOM_PTS);
export const xHalfW = z => evalSpline(z, HALF_W_PTS);
export const yHoodCenter = z => evalSpline(z, HOOD_CENTER_PTS);
export const yRoofCenter = z => evalSpline(z, ROOF_CENTER_PTS);
export const yRoofSide = z => evalSpline(z, ROOF_SIDE_Y_PTS);
export const xRoofHalfW = z => evalSpline(z, ROOF_HALF_W_PTS);
export const yTrunkCenter = z => evalSpline(z, TRUNK_CENTER_PTS);

// Exact front bumper surface parameterization (wraps smoothly all the way to front wheel arch at Z=3.74!)
function frontBumperZ(au, tv){
  const zPlan = (Z_FRONT - 0.16) - (Z_FRONT - 0.16 - 3.74) * Math.pow(au, 2.85);
  const midCurve = Math.sin(tv * Math.PI) * 0.14 * (1 - 0.55 * au * au);
  const chinRake = tv < 0.30 ? -0.38 * Math.pow((0.30 - tv) / 0.30, 1.5) * (1 - 0.5 * au) : 0;
  const topSlope = tv > 0.72 ? -0.40 * Math.pow((tv - 0.72) / 0.28, 1.4) * (1 - 0.35 * au * au) : 0;
  return Math.min(Z_FRONT - 0.08, zPlan + midCurve + chinRake + topSlope);
}

// Exact inverse mapping: given world (x, y) on the front nose, returns the EXACT painted bumper Z at that point!
function frontBumperZAtXY(x, y){
  const au = (2 / Math.PI) * Math.asin(clamp(Math.abs(x) / 8.86, 0, 1));
  const yLo = -3.02 - 0.42 * Math.pow(au, 1.7);
  const yHi = 1.56 + 0.55 * Math.pow(au, 1.6);
  const tv = clamp((y - yLo) / Math.max(0.5, yHi - yLo), 0, 1);
  return frontBumperZ(au, tv);
}

// Rear bumper wraps smoothly forward all the way to the rear wheel arch at Z=-30.74!
function rearBumperZ(au, tv){
  const zPlan = (Z_REAR + 0.04) + (-30.74 - (Z_REAR + 0.04)) * Math.pow(au, 2.95);
  const shelf = -Math.sin(tv * Math.PI) * 0.12 * (1 - 0.50 * au * au);
  const underTuck = tv < 0.32 ? 0.48 * Math.pow((0.32 - tv) / 0.32, 1.5) * (1 - 0.5 * au) : 0;
  return Math.max(Z_REAR, zPlan + shelf + underTuck);
}

function sideWidthFactor(t){
  if(t <= 0) return 0.895;
  if(t >= 1) return 0.940;
  const lowerTuck = 0.895 + 0.088 * Math.sin(Math.min(1, t / 0.45) * Math.PI * 0.5);
  const scallop = -0.022 * Math.exp(-Math.pow((t - 0.16) / 0.09, 2));
  const belly = 0.015 * Math.sin(t * Math.PI);
  const shoulderCrease = 0.020 * Math.exp(-Math.pow((t - 0.80) / 0.09, 2));
  const upperBevel = t > 0.80 ? -0.058 * Math.pow((t - 0.80) / 0.20, 1.35) : 0;
  return Math.min(1.0, lowerTuck + scallop + belly + shoulderCrease + upperBevel);
}

function sidePoint(sign, z, t, extraFlare = 0){
  const yb = yBottom(z), yt = yBelt(z);
  const y = yb + (yt - yb) * t;
  const x = sign * Math.min(X_MAX, xHalfW(z) * sideWidthFactor(t) + extraFlare);
  return [x, y, z];
}

function addGridSurface(mesh, grid, flip = false){
  const rows = grid.length, cols = grid[0].length;
  const start = mesh.p.length / 3;
  for(let r = 0; r < rows; r++){
    for(let c = 0; c < cols; c++){
      const p = grid[r][c];
      mesh.p.push(p[0], p[1], p[2]);
    }
  }
  for(let r = 0; r < rows - 1; r++){
    for(let c = 0; c < cols - 1; c++){
      const a = start + r * cols + c;
      const b = a + 1;
      const d = a + cols;
      const e = d + 1;
      if(!flip) mesh.i.push(a, b, e, a, e, d);
      else mesh.i.push(a, e, b, a, d, e);
    }
  }
}

function addThickPanel(mesh, outerGrid, offsetFn, flip = false){
  const rows = outerGrid.length, cols = outerGrid[0].length;
  const innerGrid = outerGrid.map((row, r) => row.map((p, c) => {
    const o = offsetFn(p, r / (rows - 1), c / (cols - 1));
    return [p[0] + o[0], p[1] + o[1], p[2] + o[2]];
  }));
  addGridSurface(mesh, outerGrid, flip);
  addGridSurface(mesh, innerGrid, !flip);
  const stitchEdge = (edgeA, edgeB, rev) => {
    const st = mesh.p.length / 3, n = edgeA.length;
    for(let k = 0; k < n; k++) mesh.p.push(...edgeA[k]);
    for(let k = 0; k < n; k++) mesh.p.push(...edgeB[k]);
    for(let k = 0; k < n - 1; k++){
      const a = st + k, b = st + k + 1, c = st + n + k, d = st + n + k + 1;
      if(!rev) mesh.i.push(a, b, d, a, d, c);
      else mesh.i.push(a, d, b, a, c, d);
    }
  };
  stitchEdge(outerGrid[0], innerGrid[0], !flip);
  stitchEdge(outerGrid[rows-1], innerGrid[rows-1], flip);
  stitchEdge(outerGrid.map(r => r[0]), innerGrid.map(r => r[0]), flip);
  stitchEdge(outerGrid.map(r => r[cols-1]), innerGrid.map(r => r[cols-1]), !flip);
}

// =========================================================================
// 1. SCULPTED 2014 CRUZE HOOD (with V-creases, flush cowl & rounded nose)
// =========================================================================
function buildHoodMesh(){
  const m = new Mesh();
  const nz = 18, nx = 22;
  const grid = [];
  for(let iz = 0; iz <= nz; iz++){
    const tz = iz / nz;
    const zBase = -5.05 + tz * (9.08 - (-5.05));
    const row = [];
    for(let ix = 0; ix <= nx; ix++){
      const u = (ix / nx) * 2 - 1;
      const au = Math.abs(u);
      // Curved front leading edge follows upper grille & headlamp sweep
      const frontArc = Math.pow(tz, 2.2) * (1.28 * au * au);
      const z = zBase - frontArc;
      const wHood = Math.min(8.18, xHalfW(z) * (0.915 - 0.05 * tz));
      const x = u * wHood;
      const yC = yHoodCenter(z);
      const yEdge = yBelt(z) + 0.06;
      const crown = yC - (yC - yEdge) * Math.pow(au, 1.85);
      const creasePos = 0.56 - 0.22 * tz;
      const crease = 0.14 * Math.exp(-Math.pow((au - creasePos) / 0.11, 2)) * Math.sin(tz * Math.PI);
      const centerDome = 0.09 * (1 - au * au) * Math.sin(tz * Math.PI);
      // Slight gentle nose turndown to meet upper grille smoothly
      const noseDrop = tz > 0.85 ? -0.18 * Math.pow((tz - 0.85) / 0.15, 1.6) * (1 - 0.3 * au * au) : 0;
      row.push([x, crown + crease + centerDome + noseDrop, z]);
    }
    grid.push(row);
  }
  addThickPanel(m, grid, () => [0, -0.09, 0], false);
  return m.finish();
}

// =========================================================================
// 2. SCULPTED ROOF (smooth coupe-like arch peaking at exact 1475 mm)
// =========================================================================
function buildRoofMesh(){
  const m = new Mesh();
  const nz = 16, nx = 18;
  const grid = [];
  for(let iz = 0; iz <= nz; iz++){
    const tz = iz / nz;
    const z = -23.60 + tz * (-11.40 - (-23.60));
    const yC = yRoofCenter(z), yS = yRoofSide(z), hw = xRoofHalfW(z);
    const row = [];
    for(let ix = 0; ix <= nx; ix++){
      const u = (ix / nx) * 2 - 1, au = Math.abs(u);
      const x = u * hw;
      let y = yC - (yC - yS) * Math.pow(au, 2.05);
      if(au > 0.84 && au < 0.94) y -= 0.035 * Math.sin(((au - 0.84) / 0.10) * Math.PI);
      row.push([x, y, z]);
    }
    grid.push(row);
  }
  addThickPanel(m, grid, () => [0, -0.10, 0], false);
  return m.finish();
}

// =========================================================================
// 3. SCULPTED WINDSHIELD & REAR GLASS
// =========================================================================
function buildWindshieldMesh(){
  const m = new Mesh();
  const nv = 12, nu = 18;
  const grid = [];
  for(let iv = 0; iv <= nv; iv++){
    const tv = iv / nv;
    const row = [];
    for(let iu = 0; iu <= nu; iu++){
      const u = (iu / nu) * 2 - 1, au = Math.abs(u);
      const zBot = -5.02 - 0.58 * au * au;
      const zTop = -11.36 - 0.42 * au * au;
      const z = zBot + (zTop - zBot) * tv;
      const hwBot = 7.90, hwTop = xRoofHalfW(-11.40) - 0.10;
      const hw = hwBot + (hwTop - hwBot) * Math.pow(tv, 0.92);
      const x = u * hw;
      const yBot = 3.44 - 0.44 * au * au;
      const yTop = yRoofCenter(-11.40) - (yRoofCenter(-11.40) - yRoofSide(-11.40)) * Math.pow(au, 2.05);
      const bulge = 0.20 * Math.sin(tv * Math.PI) * (1 - 0.35 * au * au);
      row.push([x, yBot + (yTop - yBot) * tv + bulge, z]);
    }
    grid.push(row);
  }
  addThickPanel(m, grid, () => [0, -0.05, -0.04], false);
  return m.finish();
}

function buildRearGlassMesh(){
  const m = new Mesh();
  const nv = 12, nu = 18;
  const grid = [];
  for(let iv = 0; iv <= nv; iv++){
    const tv = iv / nv;
    const row = [];
    for(let iu = 0; iu <= nu; iu++){
      const u = (iu / nu) * 2 - 1, au = Math.abs(u);
      const zTop = -23.56 + 0.35 * au * au;
      const zBot = -30.18 + 0.50 * au * au;
      const z = zTop + (zBot - zTop) * tv;
      const hwTop = xRoofHalfW(-23.60) - 0.08, hwBot = 7.55;
      const hw = hwTop + (hwBot - hwTop) * Math.pow(tv, 0.90);
      const x = u * hw;
      const yTop = yRoofCenter(-23.60) - (yRoofCenter(-23.60) - yRoofSide(-23.60)) * Math.pow(au, 2.05);
      const yBot = yTrunkCenter(-30.15) - 0.36 * au * au;
      const bulge = 0.18 * Math.sin(tv * Math.PI) * (1 - 0.35 * au * au);
      row.push([x, yTop + (yBot - yTop) * tv + bulge, z]);
    }
    grid.push(row);
  }
  addThickPanel(m, grid, () => [0, -0.05, 0.04], false);
  return m.finish();
}

// =========================================================================
// 4. SCULPTED TRUNK LID (smooth transition to rear quarters & bumper shelf)
// =========================================================================
function buildTrunkLidMesh(){
  const m = new Mesh();
  const nx = 18;
  const grid = [];
  const profile = [
    [-30.18, 4.24, 7.62],
    [-31.80, 4.14, 7.58],
    [-33.60, 4.04, 7.42],
    [-35.20, 3.94, 7.12],
    [-35.84, 3.92, 6.84], // integrated ducktail lip
    [-36.14, 3.55, 6.64],
    [-36.34, 2.75, 6.46],
    [-36.44, 1.95, 6.30],
    [-36.48, 1.20, 6.18]
  ];
  for(let ip = 0; ip < profile.length; ip++){
    const [zBase, yBase, hw] = profile[ip];
    const row = [];
    for(let ix = 0; ix <= nx; ix++){
      const u = (ix / nx) * 2 - 1, au = Math.abs(u);
      const x = u * hw;
      const zCurve = ip >= 4 ? 0.42 * au * au : 0.25 * au * au;
      const yDrop = ip <= 4 ? 0.34 * au * au : 0.14 * au * au;
      const pocket = (ip >= 6 && ip <= 7 && au < 0.34) ? 0.15 * (1 - Math.pow(au / 0.34, 4)) : 0;
      row.push([x, yBase - yDrop, zBase + zCurve + pocket]);
    }
    grid.push(row);
  }
  addThickPanel(m, grid, (p, tr) => tr < 0.5 ? [0, -0.09, 0] : [0, 0, 0.09], false);
  return m.finish();
}

// =========================================================================
// 5. SCULPTED FRONT & REAR DOORS (REAR DOOR CURVES AROUND REAR WHEEL ARCH!)
// =========================================================================
function buildDoorMesh(sign, isFront){
  const m = new Mesh();
  const nz = 14, nt = 16;
  const rArchClear = 3.84; // slightly larger than rear wheel arch radius (3.72) for clean shutline!
  const grid = [];

  for(let it = 0; it <= nt; it++){
    const t = 0.05 + (it / nt) * 0.95;
    const row = [];
    for(let iz = 0; iz <= nz; iz++){
      const tz = iz / nz;
      let zStart = isFront ? -5.92 : -16.44;
      let zEnd = isFront ? -16.30 : -26.45;
      if(!isFront){
        // Real 2014 Cruze rear door trailing edge curves forward along the rear wheel arch!
        const yApprox = -3.52 + (3.65 - (-3.52)) * t;
        const dy = yApprox - (-2.10);
        if(Math.abs(dy) < rArchClear){
          const zArchFront = -27.0 + Math.sqrt(rArchClear * rArchClear - dy * dy);
          zEnd = Math.max(zEnd, zArchFront);
        }
      }
      const z = zStart + (zEnd - zStart) * tz;
      const p = sidePoint(sign, z, t);
      const seam = (iz === 0 || iz === nz) ? -0.035 : 0;
      row.push([p[0] + sign * seam, p[1], p[2]]);
    }
    grid.push(row);
  }
  addThickPanel(m, grid, () => [-sign * 0.14, 0, 0], sign < 0);
  return m.finish();
}

// =========================================================================
// 6. SCULPTED CURVED SIDE GLASS
// =========================================================================
function buildSideGlassMesh(sign, isFront){
  const m = new Mesh();
  const z0 = isFront ? -6.45 : -16.75;
  const z1 = isFront ? -16.10 : -25.15;
  const nz = 12, nv = 8;
  const grid = [];
  for(let iz = 0; iz <= nz; iz++){
    const tz = iz / nz;
    const z = z0 + (z1 - z0) * tz;
    const yb = yBelt(z) + 0.05;
    let yTop, xTop;
    if(isFront){
      const zA = -11.55;
      if(z > zA){
        const k = clamp((z - z0) / (zA - z0), 0, 1);
        yTop = (yBelt(z0) + 0.25) + (yRoofSide(zA) - 0.35 - (yBelt(z0) + 0.25)) * Math.pow(k, 0.92);
        xTop = (xHalfW(z0) * 0.92) + (xRoofHalfW(zA) + 0.15 - xHalfW(z0) * 0.92) * k;
      } else {
        yTop = yRoofSide(z) - 0.32;
        xTop = xRoofHalfW(z) + 0.15;
      }
    } else {
      const zC = -23.10;
      if(z < zC){
        const k = clamp((z - zC) / (z1 - zC), 0, 1);
        yTop = (yRoofSide(zC) - 0.34) - ((yRoofSide(zC) - 0.34) - (yBelt(z1) + 0.65)) * Math.pow(k, 1.15);
        xTop = (xRoofHalfW(zC) + 0.18) + (xHalfW(z1) * 0.91 - (xRoofHalfW(zC) + 0.18)) * k;
      } else {
        yTop = yRoofSide(z) - 0.32;
        xTop = xRoofHalfW(z) + 0.15;
      }
    }
    const xBot = xHalfW(z) * 0.928;
    const row = [];
    for(let iv = 0; iv <= nv; iv++){
      const tv = iv / nv;
      const y = yb + (yTop - yb) * tv;
      const bulge = 0.12 * Math.sin(tv * Math.PI);
      row.push([sign * (xBot + (xTop - xBot) * Math.pow(tv, 0.95) + bulge), y, z]);
    }
    grid.push(row);
  }
  addThickPanel(m, grid, () => [-sign * 0.045, 0, 0], sign > 0);
  return m.finish();
}

// =========================================================================
// 7. SCULPTED A / B / C PILLARS
// =========================================================================
function buildPillarMesh(sign, kind){
  const m = new Mesh();
  if(kind === 'A'){
    const pts = [];
    for(let i = 0; i <= 10; i++){
      const t = i / 10;
      const z = -5.45 + (-11.55 - (-5.45)) * t;
      const y = 3.05 + (yRoofSide(-11.45) - 3.05) * Math.pow(t, 0.96);
      const x = sign * (8.18 + (xRoofHalfW(-11.45) - 8.18) * t);
      pts.push([x, y, z]);
    }
    m.tube(pts, 0.34, 12);
  } else if(kind === 'B'){
    const pts = [];
    for(let i = 0; i <= 8; i++){
      const t = i / 8;
      const y = yBelt(-16.40) - 0.1 + (yRoofSide(-16.40) - (yBelt(-16.40) - 0.1)) * t;
      const x = sign * (xHalfW(-16.40) * 0.92 + (xRoofHalfW(-16.40) + 0.08 - xHalfW(-16.40) * 0.92) * t);
      pts.push([x, y, -16.40]);
    }
    m.tube(pts, 0.36, 12);
  } else {
    const nv = 10, nz = 8;
    const grid = [];
    for(let iv = 0; iv <= nv; iv++){
      const tv = iv / nv;
      const row = [];
      for(let iz = 0; iz <= nz; iz++){
        const tz = iz / nz;
        const zBot = -25.10 + (-29.95 - (-25.10)) * tz;
        const zTop = -22.85 + (-23.95 - (-22.85)) * tz;
        const z = zBot + (zTop - zBot) * tv;
        const yBot = yBelt(zBot) - 0.04;
        const yTop = yRoofSide(-23.40);
        const y = yBot + (yTop - yBot) * tv;
        const xBot = xHalfW(zBot) * 0.935;
        const xTop = xRoofHalfW(-23.40) + 0.04;
        const bulge = 0.10 * Math.sin(tv * Math.PI);
        row.push([sign * (xBot + (xTop - xBot) * tv + bulge), y, z]);
      }
      grid.push(row);
    }
    addThickPanel(m, grid, () => [-sign * 0.22, -0.05, 0], sign > 0);
  }
  return m.finish();
}

// =========================================================================
// 8. SCULPTED FRONT FENDERS & REAR QUARTER PANELS (TRUE CIRCULAR FRONT & REAR ARCHES!)
// =========================================================================
function buildFenderWithArch(sign, isFront){
  const m = new Mesh();
  const zAxle = isFront ? 0.0 : -27.0;
  const rArch = 3.72;
  // Front fender spans A-pillar (-5.88) across front wheel arch to bumper seam (+4.40)
  // Rear quarter spans rear door arch (-23.18) across rear wheel arch to taillight (-35.40), stepping above rear bumper behind Z=-30.74!
  const zA = isFront ? -5.88 : -23.18;
  const zB = isFront ? 4.35 : -35.40;
  const nz = 34, nt = 14;
  const grid = [];

  for(let iz = 0; iz <= nz; iz++){
    const tz = iz / nz;
    const z = zA + (zB - zA) * tz;
    const dz = z - zAxle;
    const inArch = Math.abs(dz) < rArch - 0.04;
    const yArch = inArch ? (-2.10 + Math.sqrt(Math.max(0, rArch * rArch - dz * dz))) : -99;
    let yLo = Math.max(yBottom(z), yArch);
    const yHi = yBelt(z) + (isFront ? 0.04 : 0.10);
    if(!isFront && z > -26.40 && !inArch){
      yLo = Math.min(yHi - 0.22, Math.max(yLo, yHi - 0.35));
    }
    // Behind rear wheel arch (z < -30.74), rear quarter sits cleanly ABOVE the wrap-around rear bumper seam (y ≈ 1.85 -> 1.98)
    if(!isFront && z < -30.74){
      const k = clamp((-30.74 - z) / 4.66, 0, 1);
      yLo = Math.max(yLo, 1.45 + 0.55 * k);
    }
    // Ahead of front wheel arch (z > 3.74), front fender sits cleanly ABOVE the wrap-around front bumper seam
    if(isFront && z > 3.74){
      yLo = Math.max(yLo, 1.55);
    }
    const row = [];
    for(let it = 0; it <= nt; it++){
      const u = it / nt;
      const y = yLo + (yHi - yLo) * u;
      const tNorm = clamp((y - yBottom(z)) / Math.max(0.5, yHi - yBottom(z)), 0, 1);
      const rFromAxle = Math.hypot(dz, y - (-2.10));
      const archLip = Math.exp(-Math.pow((rFromAxle - (rArch + 0.15)) / 0.32, 2)) * 0.16;
      const p = sidePoint(sign, z, tNorm, archLip);
      row.push([p[0], y, z]);
    }
    grid.push(row);
  }
  addThickPanel(m, grid, () => [-sign * 0.14, 0, 0], isFront ? sign < 0 : sign > 0);

  const crownStart = isFront ? -5.88 : -26.50;
  const crownGrid = [];
  for(let iz = 0; iz <= 18; iz++){
    const tz = iz / 18;
    const z = crownStart + (zB - crownStart) * tz;
    const xOuter = Math.min(X_MAX, xHalfW(z) * 0.94);
    const xInner = isFront ? Math.min(7.90, xHalfW(z) * (0.905 - 0.05 * tz)) : Math.min(7.45, xHalfW(z) * 0.84);
    const yOuter = yBelt(z) + (isFront ? 0.04 : 0.10);
    const yInner = isFront ? (yOuter + 0.10) : (yOuter + 0.16);
    crownGrid.push([
      [sign * xOuter, yOuter, z],
      [sign * ((xOuter + xInner) * 0.5), (yOuter + yInner) * 0.5 + 0.03, z],
      [sign * xInner, yInner, z]
    ]);
  }
  addThickPanel(m, crownGrid, () => [0, -0.09, 0], isFront ? sign < 0 : sign > 0);
  return m.finish();
}

// =========================================================================
// 9. SCULPTED WRAP-AROUND FRONT FASCIA (WRAPS TO FRONT WHEEL ARCH AT Z=3.74!)
// =========================================================================
function buildFrontFasciaMesh(){
  const m = new Mesh();
  const nu = 36, nv = 14;
  const grid = [];
  for(let iv = 0; iv <= nv; iv++){
    const tv = iv / nv;
    const row = [];
    for(let iu = 0; iu <= nu; iu++){
      const u = (iu / nu) * 2 - 1;
      const au = Math.abs(u);
      const z = frontBumperZ(au, tv);
      const yLo = -3.02 - 0.42 * Math.pow(au, 1.7); // meets front wheel arch sill smoothly at -3.44!
      const yHi = 1.56 + 0.55 * Math.pow(au, 1.6);  // sweeps cleanly under the huge Cruze headlamps up to the wheel arch!
      const y = yLo + (yHi - yLo) * tv;
      const hw = Math.min(8.86, 8.86 * Math.sin(au * Math.PI * 0.5));
      const tuck = 1 - 0.045 * Math.pow(1 - tv, 1.8);
      row.push([Math.sign(u || 1) * hw * tuck, y, z]);
    }
    grid.push(row);
  }
  addThickPanel(m, grid, (p) => [-Math.sign(p[0]) * 0.06, 0, -0.14], false);
  return m.finish();
}

// =========================================================================
// 10. SCULPTED WRAP-AROUND REAR FASCIA (WRAPS TO REAR WHEEL ARCH AT Z=-30.74!)
// =========================================================================
function buildRearFasciaMesh(){
  const m = new Mesh();
  const nu = 36, nv = 14;
  const grid = [];
  for(let iv = 0; iv <= nv; iv++){
    const tv = iv / nv;
    const row = [];
    for(let iu = 0; iu <= nu; iu++){
      const u = (iu / nu) * 2 - 1, au = Math.abs(u);
      const z = rearBumperZ(au, tv);
      const yLo = -2.85 - 0.61 * Math.pow(au, 1.6); // meets rear wheel arch sill cleanly at -3.46!
      const yHi = 1.24 + 0.72 * Math.pow(au, 1.8);  // sweeps cleanly under trunk & taillights to rear quarter seam!
      const y = yLo + (yHi - yLo) * tv;
      const hw = Math.min(8.86, 8.86 * Math.sin(au * Math.PI * 0.5));
      const tuck = 1 - 0.04 * Math.pow(1 - tv, 1.8);
      row.push([Math.sign(u || 1) * hw * tuck, y, z]);
    }
    grid.push(row);
  }
  addThickPanel(m, grid, (p) => [-Math.sign(p[0]) * 0.06, 0, 0.14], true);
  return m.finish();
}

// =========================================================================
// 11. ICONIC 2014 CRUZE SWEPT-BACK WRAP-AROUND HEADLAMPS & TAILLIGHTS
// =========================================================================
function buildHeadlampMesh(sign){
  const m = new Mesh();
  // Full, bold, 100% UNOCCLUDED 2014 Cruze swept-back boomerang headlamp hugging exact frontBumperZAtXY!
  const nu = 18, nv = 9;
  const grid = [];
  for(let iv = 0; iv <= nv; iv++){
    const tv = iv / nv;
    const row = [];
    for(let iu = 0; iu <= nu; iu++){
      const tu = iu / nu; // 0 = inner grille corner (X=3.9), 1 = swept-back fender tip (X=8.78)
      const xAbs = 3.92 + (8.76 - 3.92) * Math.pow(tu, 0.80);
      const yLo = 0.72 + 1.24 * Math.pow(tu, 0.88);
      const height = 1.15 * Math.sin(Math.pow(tu, 0.58) * Math.PI * 0.78 + 0.28);
      const y = yLo + height * tv;
      const zSurf = frontBumperZAtXY(xAbs, y);
      const bulge = 0.24 * Math.sin(tv * Math.PI) * Math.sin(tu * Math.PI * 0.85 + 0.15);
      const z = Math.min(Z_FRONT - 0.10, zSurf + 0.20 + bulge * 0.85);
      const x = sign * Math.min(X_MAX - 0.04, xAbs + bulge * 0.55 * tu);
      row.push([x, y, z]);
    }
    grid.push(row);
  }
  addThickPanel(m, grid, () => [-sign * 0.20, -0.05, -0.30], sign < 0);
  // Crisp internal projector rings + LED brow outline visible through the sculpted lens
  for(const [xP, yP, rP] of [[5.25, 1.48, 0.30], [6.65, 1.78, 0.28]]){
    const zP = frontBumperZAtXY(xP, yP) + 0.24;
    m.ring([sign * xP, yP, zP], rP, 0.055, 2);
  }
  return m.finish();
}

function buildTaillightMesh(sign){
  const m = new Mesh();
  const nu = 16, nv = 8;
  const grid = [];
  for(let iv = 0; iv <= nv; iv++){
    const tv = iv / nv;
    const row = [];
    for(let iu = 0; iu <= nu; iu++){
      const tu = iu / nu;
      const z = -36.48 + (-32.40 - (-36.48)) * Math.pow(tu, 1.55);
      const x = sign * (3.45 + (8.68 - 3.45) * Math.pow(tu, 0.72));
      const yLo = 1.96 + 0.34 * tu;
      const height = 1.18 * (1 - 0.32 * tu);
      const y = yLo + height * tv;
      const bulge = 0.18 * Math.sin(tv * Math.PI) * Math.sin(tu * Math.PI);
      row.push([x + sign * bulge * 0.75, y, z - bulge * 1.1]);
    }
    grid.push(row);
  }
  addThickPanel(m, grid, () => [-sign * 0.18, -0.04, 0.26], sign > 0);
  return m.finish();
}

// =========================================================================
// 12. PROMINENT SCULPTED AERODYNAMIC SIDE WING MIRRORS
// =========================================================================
function buildMirrorMesh(sign){
  const m = new Mesh();
  m.box([sign * 8.38, 3.08, -7.15], [0.22, 0.56, 0.85]);
  m.tube([[sign * 8.42, 3.12, -7.20], [sign * 9.30, 3.48, -7.55]], 0.18, 12);
  const nu = 16, nv = 10;
  const grid = [];
  for(let iv = 0; iv <= nv; iv++){
    const v = -Math.PI * 0.5 + (iv / nv) * Math.PI;
    const row = [];
    for(let iu = 0; iu <= nu; iu++){
      const u = (iu / nu) * Math.PI * 2;
      const rx = 1.08, ry = 0.58, rz = 0.72;
      const cx = sign * 9.88, cy = 3.68, cz = -7.65;
      const px = cx + rx * Math.cos(v) * Math.cos(u);
      const py = cy + ry * Math.sin(v);
      const pz = cz + rz * Math.cos(v) * Math.sin(u) - 0.18 * Math.max(0, Math.cos(u) * sign);
      row.push([px, py, pz]);
    }
    grid.push(row);
  }
  addGridSurface(m, grid, false);
  return m.finish();
}

// =========================================================================
// 13. DARK INNER WHEEL-WELL LINERS & ROCKER SIDE SKIRTS
// =========================================================================
function buildWheelWellLinerMesh(sign, isFront){
  const m = new Mesh();
  const zAxle = isFront ? 0.0 : -27.0;
  const rInner = 3.68, xOuter = sign * 8.64, xInner = sign * 6.30;
  const n = 22;
  const grid = [];
  for(let k = 0; k <= n; k++){
    const a = -0.08 + (k / n) * (Math.PI + 0.16);
    grid.push([[xOuter, -2.10 + rInner * Math.sin(a), zAxle + rInner * Math.cos(a)], [xInner, -2.10 + rInner * Math.sin(a), zAxle + rInner * Math.cos(a)]]);
  }
  addThickPanel(m, grid, () => [0, 0.06, 0], sign > 0);
  return m.finish();
}

function buildRockerSkirtMesh(sign){
  const m = new Mesh();
  const nz = 18, nt = 6;
  const grid = [];
  for(let iz = 0; iz <= nz; iz++){
    const z = -3.95 + (-23.10 - (-3.95)) * (iz / nz);
    const row = [];
    for(let it = 0; it <= nt; it++){
      const t = (it / nt) * 0.13;
      const p = sidePoint(sign, z, t);
      row.push([p[0] + sign * 0.05, p[1] - 0.03, z]);
    }
    grid.push(row);
  }
  addThickPanel(m, grid, () => [-sign * 0.36, 0.06, 0], sign > 0);
  return m.finish();
}

// =========================================================================
// 14. PROUD, UNOCCLUDED 2014 CHEVROLET DUAL-PORT GRILLE, CHROME SURROUND, BOWTIE & FOG PODS!
// =========================================================================
function buildCruzeDualPortGrille(upper){
  const m = new Mesh();
  const nu = 22, nv = 6;
  const grid = [];
  const y0 = upper ? 0.44 : -2.32;
  const y1 = upper ? 1.46 : -0.26;
  const wTop = upper ? 3.85 : 4.55;
  const wBot = upper ? 3.45 : 3.90;
  for(let iv = 0; iv <= nv; iv++){
    const tv = iv / nv;
    const y = y0 + (y1 - y0) * tv;
    const hw = wBot + (wTop - wBot) * tv;
    const row = [];
    for(let iu = 0; iu <= nu; iu++){
      const u = (iu / nu) * 2 - 1;
      const x = u * hw;
      const z = Math.min(Z_FRONT - 0.04, frontBumperZAtXY(x, y) + 0.09);
      row.push([x, y, z]);
    }
    grid.push(row);
  }
  addThickPanel(m, grid, () => [0, 0, -0.14], false);
  const slats = upper ? 3 : 5;
  for(let s = 1; s < slats; s++){
    const tv = s / slats;
    const y = y0 + (y1 - y0) * tv;
    const hw = wBot + (wTop - wBot) * tv;
    const pts = [];
    for(let k = 0; k <= 12; k++){
      const u = -1 + 2 * k / 12, x = u * hw * 0.96;
      pts.push([x, y, Math.min(Z_FRONT - 0.065, frontBumperZAtXY(x, y) + 0.13)]);
    }
    m.tube(pts, 0.055, 8);
  }
  return m.finish();
}

function buildCruzeGrilleChromeSurround(){
  const m = new Mesh();
  const rTube = 0.085;
  for(const [y0, y1, wB, wT] of [[0.44, 1.48, 3.48, 3.88], [-2.35, -0.24, 3.94, 4.58]]){
    const loop = [];
    for(let k = 0; k <= 12; k++){
      const u = -1 + 2 * k / 12, x = u * wT;
      loop.push([x, y1, Math.min(Z_FRONT - rTube - 0.01, frontBumperZAtXY(x, y1) + 0.12)]);
    }
    for(let k = 0; k <= 12; k++){
      const u = 1 - 2 * k / 12, x = u * wB;
      loop.push([x, y0, Math.min(Z_FRONT - rTube - 0.01, frontBumperZAtXY(x, y0) + 0.12)]);
    }
    loop.push(loop[0]);
    m.tube(loop, rTube, 10, false);
  }
  return m.finish();
}

function buildCruzeBowtie(){
  const m = new Mesh();
  const yC = 0.09;
  m.box([0, yC, Z_FRONT - 0.11], [1.65, 0.36, 0.18]);
  m.box([0, yC, Z_FRONT - 0.06], [0.64, 0.56, 0.12]);
  return m.finish();
}

function buildCruzeFogPod(sign){
  const m = new Mesh();
  // Bold 2014 Cruze facelift fog lamp pod hugging the EXACT curved bumper cheek using frontBumperZAtXY!
  const y0 = -1.92, y1 = -0.78;
  const xIn = 5.05, xOut = 7.35;
  const grid = [];
  for(let iv = 0; iv <= 5; iv++){
    const tv = iv / 5, y = y0 + (y1 - y0) * tv;
    const row = [];
    for(let iu = 0; iu <= 8; iu++){
      const tu = iu / 8;
      const xAbs = xIn + (xOut - xIn) * tu;
      const z = frontBumperZAtXY(xAbs, y) + 0.12;
      row.push([sign * xAbs, y, z]);
    }
    grid.push(row);
  }
  addThickPanel(m, grid, () => [-sign * 0.08, 0, -0.18], sign < 0);
  // Bright circular projector fog lamp lens + bezel ring sitting cleanly proud of the dark fog pod!
  const xL = 6.25, yL = -1.35;
  const zL = frontBumperZAtXY(xL, yL) + 0.18;
  m.cyl([sign * xL, yL, zL], 0.36, 0.24, 2, 20);
  m.ring([sign * xL, yL, zL + 0.12], 0.40, 0.055, 2);
  return m.finish();
}

function buildWindowBeltChrome(sign){
  const m = new Mesh();
  const pts = [];
  for(let k = 0; k <= 18; k++){
    const z = -6.00 + (-26.50 - (-6.00)) * (k / 18);
    pts.push([sign * (xHalfW(z) * 0.946), yBelt(z) + 0.05, z]);
  }
  m.tube(pts, 0.055, 8);
  return m.finish();
}

function buildRearQuarterGlass(sign){
  const m = new Mesh();
  const grid = [
    [[sign * (xHalfW(-25.20) * 0.925), yBelt(-25.20) + 0.08, -25.20], [sign * (xHalfW(-27.60) * 0.925), yBelt(-27.60) + 0.12, -27.60]],
    [[sign * (xRoofHalfW(-23.40) + 0.32), yRoofSide(-23.40) - 0.65, -24.10], [sign * (xHalfW(-27.20) * 0.90), yBelt(-27.20) + 0.95, -26.85]]
  ];
  addThickPanel(m, grid, () => [-sign * 0.04, 0, 0], sign > 0);
  return m.finish();
}

function buildDoorWeatherMesh(sign, isFront){
  const m = new Mesh();
  const z0 = isFront ? -6.10 : -16.58;
  const z1 = isFront ? -16.22 : -25.10;
  const zTop0 = isFront ? -11.55 : -16.65;
  const zTop1 = isFront ? -16.22 : -23.10;
  const loop = [
    [sign * (xHalfW(z0) * 0.89), -3.10, z0],
    [sign * (xHalfW(z1) * 0.89), isFront ? -3.10 : -1.50, z1],
    [sign * (xHalfW(z1) * 0.90), yBelt(z1), z1],
    [sign * (xRoofHalfW(zTop1) + 0.08), yRoofSide(zTop1) - 0.25, zTop1],
    [sign * (xRoofHalfW(zTop0) + 0.08), yRoofSide(zTop0) - 0.25, zTop0],
    [sign * (xHalfW(z0) * 0.90), yBelt(z0), z0],
    [sign * (xHalfW(z0) * 0.89), -3.10, z0]
  ];
  m.tube(loop, 0.055, 10, false);
  return m.finish();
}

export function applyCruze2014Exterior(parts){
  const paintDefault = '#8fa1b3'; // Satin Steel Metallic
  const glassColor = '#28455c';
  const darkTrim = '#182028';
  const chromeColor = '#e2ebf2';
  const headlampColor = '#5d7e96';
  const taillightColor = '#c22828';

  const replaceMap = new Map([
    ['hood', { geom: buildHoodMesh(), color: paintDefault, paintable: true, name: '2014 크루즈 스컬프티드 본네트 (V-크리즈)' }],
    ['roof', { geom: buildRoofMesh(), color: paintDefault, paintable: true, name: '2014 크루즈 쿠페형 아치 루프 패널' }],
    ['windshield', { geom: buildWindshieldMesh(), color: glassColor, opacity: 0.44, name: '곡면 전면 접합 윈드실드 유리' }],
    ['rear_glass', { geom: buildRearGlassMesh(), color: glassColor, opacity: 0.46, name: '패스트백 곡면 리어 글라스' }],
    ['trunk_lid', { geom: buildTrunkLidMesh(), color: paintDefault, paintable: true, name: '2014 크루즈 일체형 덕테일 트렁크 리드' }],
    ['front_fascia', { geom: buildFrontFasciaMesh(), color: paintDefault, paintable: true, name: '2014 크루즈 랩어라운드 전방 범퍼 페시아' }],
    ['rear_fascia', { geom: buildRearFasciaMesh(), color: paintDefault, paintable: true, name: '2014 크루즈 랩어라운드 후방 범퍼 페시아' }],
    ['front_door_L', { geom: buildDoorMesh(-1, true), color: paintDefault, paintable: true, name: '전방 우측 스컬프티드 도어 외판' }],
    ['front_door_R', { geom: buildDoorMesh(1, true), color: paintDefault, paintable: true, name: '전방 운전석 스컬프티드 도어 외판' }],
    ['rear_door_L', { geom: buildDoorMesh(-1, false), color: paintDefault, paintable: true, name: '후방 우측 스컬프티드 도어 외판' }],
    ['rear_door_R', { geom: buildDoorMesh(1, false), color: paintDefault, paintable: true, name: '후방 좌측 스컬프티드 도어 외판' }],
    ['sideglass_front_L', { geom: buildSideGlassMesh(-1, true), color: glassColor, opacity: 0.42 }],
    ['sideglass_front_R', { geom: buildSideGlassMesh(1, true), color: glassColor, opacity: 0.42 }],
    ['sideglass_rear_L', { geom: buildSideGlassMesh(-1, false), color: glassColor, opacity: 0.42 }],
    ['sideglass_rear_R', { geom: buildSideGlassMesh(1, false), color: glassColor, opacity: 0.42 }],
    ['A_pillar_L', { geom: buildPillarMesh(-1, 'A'), color: paintDefault, paintable: true }],
    ['A_pillar_R', { geom: buildPillarMesh(1, 'A'), color: paintDefault, paintable: true }],
    ['B_pillar_L', { geom: buildPillarMesh(-1, 'B'), color: darkTrim }],
    ['B_pillar_R', { geom: buildPillarMesh(1, 'B'), color: darkTrim }],
    ['C_pillar_L', { geom: buildPillarMesh(-1, 'C'), color: paintDefault, paintable: true }],
    ['C_pillar_R', { geom: buildPillarMesh(1, 'C'), color: paintDefault, paintable: true }],
    ['headlight_-1', { geom: buildHeadlampMesh(-1), color: headlampColor, opacity: 0.80, name: '스웹트백 랩어라운드 헤드램프 R' }],
    ['headlight_1', { geom: buildHeadlampMesh(1), color: headlampColor, opacity: 0.80, name: '스웹트백 랩어라운드 헤드램프 L' }],
    ['taillight_-1', { geom: buildTaillightMesh(-1), color: taillightColor, opacity: 0.90, name: '랩어라운드 트윈포드 리어 테일램프 R' }],
    ['taillight_1', { geom: buildTaillightMesh(1), color: taillightColor, opacity: 0.90, name: '랩어라운드 트윈포드 리어 테일램프 L' }],
    ['mirror_L', { geom: buildMirrorMesh(-1), color: paintDefault, paintable: true }],
    ['mirror_R', { geom: buildMirrorMesh(1), color: paintDefault, paintable: true }],
    ['wheelarch_FL', { geom: buildWheelWellLinerMesh(-1, true), color: darkTrim, name: '전륜 우측 이너 휠하우스 라이너' }],
    ['wheelarch_FR', { geom: buildWheelWellLinerMesh(1, true), color: darkTrim, name: '전륜 좌측 이너 휠하우스 라이너' }],
    ['wheelarch_RL', { geom: buildWheelWellLinerMesh(-1, false), color: darkTrim, name: '후륜 우측 이너 휠하우스 라이너' }],
    ['wheelarch_RR', { geom: buildWheelWellLinerMesh(1, false), color: darkTrim, name: '후륜 좌측 이너 휠하우스 라이너' }],
    ['r10_door_weather_front_-1', { geom: buildDoorWeatherMesh(-1, true), color: darkTrim }],
    ['r10_door_weather_front_1', { geom: buildDoorWeatherMesh(1, true), color: darkTrim }],
    ['r10_door_weather_rear_-1', { geom: buildDoorWeatherMesh(-1, false), color: darkTrim }],
    ['r10_door_weather_rear_1', { geom: buildDoorWeatherMesh(1, false), color: darkTrim }],
    ['r11_grille_upper', { geom: buildCruzeDualPortGrille(true), color: darkTrim }],
    ['r11_grille_lower', { geom: buildCruzeDualPortGrille(false), color: darkTrim }],
    ['r11_bowtie_emblem', { geom: buildCruzeBowtie(), color: '#eab844' }],
    ['r11_foglamp_R', { geom: buildCruzeFogPod(-1), color: '#24323f' }],
    ['r11_foglamp_L', { geom: buildCruzeFogPod(1), color: '#24323f' }]
  ]);

  const updated = parts.map(p => {
    const spec = replaceMap.get(p.id);
    if(!spec) return p;
    const isGlass = /glass|windshield/.test(p.id);
    const isLamp = /headlight|taillight/.test(p.id);
    return {
      ...p,
      ...(spec.name ? { name: spec.name } : {}),
      ...spec.geom,
      color: spec.color ?? p.color,
      opacity: spec.opacity ?? p.opacity,
      meta: {
        ...p.meta,
        r11CruzeBody: true,
        paintable: !!spec.paintable,
        materialOverride: spec.paintable
          ? { roughness: 0.16, metallic: 0.45, specular: 0.78, clearcoat: 1.0 }
          : isGlass
            ? { roughness: 0.06, metallic: 0.12, specular: 0.92, clearcoat: 1.0 }
            : isLamp
              ? { roughness: 0.10, metallic: 0.22, specular: 0.88, clearcoat: 1.0 }
              : undefined
      }
    };
  });

  const extraSpecs = [
    ['front_fender_L', '전방 우측 스컬프티드 펜더 (휠아치 플레어)', 'body', paintDefault, buildFenderWithArch(-1, true), true, 'GA 아연도금 프레스 강판 (0.7mm)', 'GM 95092195 (RH Front Fender 참고)', ['front_fascia', 'hood', 'front_door_L', 'wheelarch_FL']],
    ['front_fender_R', '전방 좌측 스컬프티드 펜더 (휠아치 플레어)', 'body', paintDefault, buildFenderWithArch(1, true), true, 'GA 아연도금 프레스 강판 (0.7mm)', 'GM 95092194 (LH Front Fender 참고)', ['front_fascia', 'hood', 'front_door_R', 'wheelarch_FR']],
    ['rear_quarter_L', '후방 우측 쿼터 패널 (리어 펜더·헌치)', 'body', paintDefault, buildFenderWithArch(-1, false), true, 'GA 아연도금 일체 프레스 강판 (0.75mm)', 'GM 95961820 (RH Rear Quarter Panel 참고)', ['rear_door_L', 'rear_fascia', 'trunk_lid', 'taillight_-1']],
    ['rear_quarter_R', '후방 좌측 쿼터 패널 (리어 펜더·헌치)', 'body', paintDefault, buildFenderWithArch(1, false), true, 'GA 아연도금 일체 프레스 강판 (0.75mm)', 'GM 95961819 (LH Rear Quarter Panel 참고)', ['rear_door_R', 'rear_fascia', 'trunk_lid', 'taillight_1']],
    ['rocker_skirt_L', '사이드 로커 스커트 몰딩 R', 'body', paintDefault, buildRockerSkirtMesh(-1), true, '도장 PP+EPDM 내충격 사이드 스커트', 'GM 13265694 (Side Rocker Sill Molding 참고)', ['sill_L', 'front_fender_L', 'rear_quarter_L']],
    ['rocker_skirt_R', '사이드 로커 스커트 몰딩 L', 'body', paintDefault, buildRockerSkirtMesh(1), true, '도장 PP+EPDM 내충격 사이드 스커트', 'GM 13265693 (Side Rocker Sill Molding 참고)', ['sill_R', 'front_fender_R', 'rear_quarter_R']],
    ['grille_chrome', '듀얼포트 그릴 크롬 서라운드 몰딩', 'body', chromeColor, buildCruzeGrilleChromeSurround(), false, '크롬 도금 ABS 외장 몰딩', 'GM 95225617 (Dual-Port Grille Chrome Trim 참고)', ['r11_grille_upper', 'r11_grille_lower', 'front_fascia']],
    ['belt_chrome_L', '사이드 윈도우 벨트라인 크롬 몰딩 R', 'body', chromeColor, buildWindowBeltChrome(-1), false, 'SUS304 스테인리스 벨트 몰딩', 'GM 95961844 (Window Beltline Chrome Molding 참고)', ['front_door_L', 'rear_door_L']],
    ['belt_chrome_R', '사이드 윈도우 벨트라인 크롬 몰딩 L', 'body', chromeColor, buildWindowBeltChrome(1), false, 'SUS304 스테인리스 벨트 몰딩', 'GM 95961843 (Window Beltline Chrome Molding 참고)', ['front_door_R', 'rear_door_R']],
    ['quarter_glass_L', 'C필러 리어 쿼터 고정 유리 R (6-윈도우)', 'body', glassColor, buildRearQuarterGlass(-1), false, '강화 안전 유리 (3.5mm) + EPDM 캡슐화', 'GM 95961872 (Rear Quarter Fixed Glass 참고)', ['C_pillar_L', 'rear_quarter_L']],
    ['quarter_glass_R', 'C필러 리어 쿼터 고정 유리 L (6-윈도우)', 'body', glassColor, buildRearQuarterGlass(1), false, '강화 안전 유리 (3.5mm) + EPDM 캡슐화', 'GM 95961871 (Rear Quarter Fixed Glass 참고)', ['C_pillar_R', 'rear_quarter_R']]
  ];

  const added = [];
  for(const [id, name, system, color, geom, paintable, materialSpec, oemRef, matingParts] of extraSpecs){
    const isGlass = id.includes('glass');
    const isChrome = id.includes('chrome');
    added.push({
      id: 'r11_' + id,
      name,
      system,
      category: 'R11 역설계 · 2014 크루즈 외장 아이덴티티',
      color,
      opacity: isGlass ? 0.44 : 1,
      ghost: false,
      explode: [id.endsWith('_L') ? -1.4 : id.endsWith('_R') ? 1.4 : 0, 0.5, 0],
      anim: { kind: 'world' },
      description: `${name}. 2014 쉐보레 크루즈(J300)의 실제 전장 4,605mm · 전폭 1,790mm · 전고 1,475mm 비율과 텀블홈/숄더 크리즈를 파라메트릭 곡면으로 모델링했습니다. [재질: ${materialSpec}]`,
      meta: {
        source: 'r11-reverse',
        r11Group: '2014 크루즈 외장 아이덴티티',
        r11CruzeBody: true,
        paintable,
        materialSpec,
        oemRef,
        matingParts,
        fastening: isGlass ? '우레탄 접착 실링' : 'M6 펜더 볼트 및 스냅 클립 체결',
        materialOverride: paintable
          ? { roughness: 0.16, metallic: 0.45, specular: 0.78, clearcoat: 1.0 }
          : isChrome
            ? { roughness: 0.12, metallic: 0.94, specular: 0.88, clearcoat: 1.0 }
            : { roughness: 0.06, metallic: 0.12, specular: 0.92, clearcoat: 1.0 }
      },
      ...geom
    });
  }

  return { parts: updated.concat(added), added };
}
