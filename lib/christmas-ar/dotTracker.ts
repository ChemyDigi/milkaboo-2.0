/**
 * Dot tracker for the Christmas card AR test.
 *
 * Finds one solid dark dot on light paper in a camera frame and works out where the paper is in 3D.
 * A circle seen in perspective is an ellipse, and that ellipse is enough to recover the circle's
 * distance and the tilt of the surface it is printed on (not its spin: a dot looks the same from
 * every side, which is the one thing the real logo will add).
 *
 * Everything here is plain arithmetic on pixel buffers: no DOM, no three.js. The engine feeds it pixels.
 */

export type Ellipse = {
  /** centre, in pixels of the image it was measured in */
  cx: number;
  cy: number;
  /** semi-axes, a >= b */
  a: number;
  b: number;
  /** direction of the major axis, radians */
  angle: number;
};

export type CirclePose = {
  /** circle centre in camera space (x right, y down, z forward), in units of the circle's radius */
  center: [number, number, number];
  /** unit normal of the circle's plane, pointing back towards the camera */
  normal: [number, number, number];
};

/* ---------- coarse detection: which blob in the frame is the dot? ---------- */

/** A pixel is "ink" when it is darker than this fraction of the brightness around it. */
const INK_RATIO = 0.55;
const MIN_AREA = 40;
const MAX_AREA_FRACTION = 0.2;
/** Steeper than this and the dot is a sliver: too little to measure. */
const MIN_AXIS_RATIO = 0.18;
const RING_SAMPLES = 32;

export class DotDetector {
  private w = 0;
  private h = 0;
  private gray = new Uint8Array(0);
  private integral = new Uint32Array(0);
  private ink = new Uint8Array(0);
  private stack = new Int32Array(0);

  private resize(w: number, h: number) {
    if (w === this.w && h === this.h) return;
    this.w = w;
    this.h = h;
    this.gray = new Uint8Array(w * h);
    this.integral = new Uint32Array((w + 1) * (h + 1));
    this.ink = new Uint8Array(w * h);
    this.stack = new Int32Array(w * h);
  }

  /**
   * Looks for the dot in a small RGBA frame (a few hundred pixels on the long side is plenty).
   * `near` is where the dot was last frame, if it was found: it breaks ties between look-alikes.
   */
  detect(rgba: Uint8ClampedArray, w: number, h: number, near?: { cx: number; cy: number } | null): Ellipse | null {
    this.resize(w, h);
    const { gray, integral, ink, stack } = this;
    const n = w * h;

    /* luminance, and its summed-area table so any local average is four lookups */
    for (let i = 0, p = 0; i < n; i++, p += 4) {
      gray[i] = (rgba[p] * 77 + rgba[p + 1] * 150 + rgba[p + 2] * 29) >> 8;
    }
    const iw = w + 1;
    for (let y = 0; y < h; y++) {
      let row = 0;
      const o = (y + 1) * iw;
      const above = y * iw;
      for (let x = 0; x < w; x++) {
        row += gray[y * w + x];
        integral[o + x + 1] = integral[above + x + 1] + row;
      }
    }

    /* ink = much darker than the neighbourhood. The window is wide so a large dot does not drag
       its own average down, and the ratio is strict so a shadow across the paper is not ink. */
    const half = Math.max(8, Math.round(Math.min(w, h) * 0.3));
    for (let y = 0; y < h; y++) {
      const y0 = y - half < 0 ? 0 : y - half;
      const y1 = y + half + 1 > h ? h : y + half + 1;
      for (let x = 0; x < w; x++) {
        const x0 = x - half < 0 ? 0 : x - half;
        const x1 = x + half + 1 > w ? w : x + half + 1;
        const sum = integral[y1 * iw + x1] - integral[y0 * iw + x1] - integral[y1 * iw + x0] + integral[y0 * iw + x0];
        const mean = sum / ((x1 - x0) * (y1 - y0));
        ink[y * w + x] = gray[y * w + x] < mean * INK_RATIO ? 1 : 0;
      }
    }

    /* walk each connected patch of ink once, measuring it as we go */
    let best: Ellipse | null = null;
    let bestScore = 0;
    const maxArea = n * MAX_AREA_FRACTION;
    for (let seed = 0; seed < n; seed++) {
      if (ink[seed] !== 1) continue;
      let top = 0;
      stack[top++] = seed;
      ink[seed] = 2;
      let area = 0;
      let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0, sg = 0;
      let edge = false;
      while (top > 0) {
        const i = stack[--top];
        const x = i % w;
        const y = (i - x) / w;
        area++;
        sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y; sg += gray[i];
        if (x === 0 || y === 0 || x === w - 1 || y === h - 1) { edge = true; continue; }
        if (ink[i - 1] === 1) { ink[i - 1] = 2; stack[top++] = i - 1; }
        if (ink[i + 1] === 1) { ink[i + 1] = 2; stack[top++] = i + 1; }
        if (ink[i - w] === 1) { ink[i - w] = 2; stack[top++] = i - w; }
        if (ink[i + w] === 1) { ink[i + w] = 2; stack[top++] = i + w; }
      }
      if (edge || area < MIN_AREA || area > maxArea) continue;

      const e = ellipseFromMoments(area, sx, sy, sxx, syy, sxy);
      if (!e || e.b / e.a < MIN_AXIS_RATIO) continue;

      /* a filled ellipse covers exactly pi*a*b: text, shadows and odd shapes do not */
      const fill = area / (Math.PI * e.a * e.b);
      if (fill < 0.82 || fill > 1.15) continue;

      /* solid inside, clean just outside, and blank evenly lit paper around it */
      if (this.ringInk(e, 0.7) < 0.94) continue;
      if (this.ringInk(e, 1.35) > 0.06) continue;
      const paper = this.ringPaper(e, 1.7);
      const margin = this.ringPaper(e, 2.3);
      if (!paper || !margin) continue;
      const inkLevel = sg / area;
      if (paper.mean < inkLevel * 2 + 12) continue;
      if (Math.min(paper.min, margin.min) < Math.max(paper.max, margin.max) * 0.6) continue;

      /* of the dots that pass, prefer big, round and high-contrast, and the one we were already on */
      let score = area * (1 - Math.abs(1 - fill)) * (paper.mean - inkLevel);
      if (near) {
        const d = Math.hypot(e.cx - near.cx, e.cy - near.cy);
        if (d < e.a * 3) score *= 3;
      }
      if (score > bestScore) {
        bestScore = score;
        best = e;
      }
    }
    return best;
  }

  /** Fraction of points on the ellipse (scaled by k) that are ink. Points off the frame count as ink. */
  private ringInk(e: Ellipse, k: number): number {
    const { w, h, ink } = this;
    const c = Math.cos(e.angle), s = Math.sin(e.angle);
    let hits = 0;
    for (let i = 0; i < RING_SAMPLES; i++) {
      const t = (i / RING_SAMPLES) * Math.PI * 2;
      const u = Math.cos(t) * e.a * k, v = Math.sin(t) * e.b * k;
      const x = Math.round(e.cx + u * c - v * s), y = Math.round(e.cy + u * s + v * c);
      if (x < 0 || y < 0 || x >= w || y >= h || ink[y * w + x] !== 0) hits++;
    }
    return hits / RING_SAMPLES;
  }

  /** Brightness of the paper around the dot, or null if the ring leaves the frame or crosses ink. */
  private ringPaper(e: Ellipse, k: number): { mean: number; min: number; max: number } | null {
    const { w, h, ink, gray } = this;
    const c = Math.cos(e.angle), s = Math.sin(e.angle);
    let sum = 0, min = 255, max = 0, dark = 0;
    for (let i = 0; i < RING_SAMPLES; i++) {
      const t = (i / RING_SAMPLES) * Math.PI * 2;
      const u = Math.cos(t) * e.a * k, v = Math.sin(t) * e.b * k;
      const x = Math.round(e.cx + u * c - v * s), y = Math.round(e.cy + u * s + v * c);
      if (x < 0 || y < 0 || x >= w || y >= h) return null;
      const g = gray[y * w + x];
      if (ink[y * w + x] !== 0) dark++;
      sum += g;
      if (g < min) min = g;
      if (g > max) max = g;
    }
    if (dark > RING_SAMPLES * 0.1) return null;
    return { mean: sum / RING_SAMPLES, min, max };
  }
}

function ellipseFromMoments(m: number, sx: number, sy: number, sxx: number, syy: number, sxy: number): Ellipse | null {
  if (m <= 0) return null;
  const cx = sx / m, cy = sy / m;
  const xx = sxx / m - cx * cx, yy = syy / m - cy * cy, xy = sxy / m - cx * cy;
  const mid = (xx + yy) / 2;
  const diff = Math.sqrt(((xx - yy) / 2) ** 2 + xy * xy);
  const l1 = mid + diff, l2 = mid - diff;
  if (!(l2 > 0)) return null;
  /* a uniform ellipse has variance (semi-axis / 2)^2 along each axis */
  return { cx, cy, a: 2 * Math.sqrt(l1), b: 2 * Math.sqrt(l2), angle: 0.5 * Math.atan2(2 * xy, xx - yy) };
}

/* ---------- refinement: measure the dot's outline to a fraction of a pixel ---------- */

export type Crop = {
  /** source rectangle in the full frame */
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  /** size to draw it at */
  dw: number;
  dh: number;
  /** crop pixels per frame pixel */
  scale: number;
};

/**
 * The square around the dot (with paper margin) to re-measure, clipped to the frame. Large dots are
 * shrunk by a whole number so both directions scale identically: a crop squeezed even half a
 * percent more one way than the other would read as tilt.
 */
export function planRefineCrop(e: Ellipse, frameW: number, frameH: number, maxSize: number): Crop {
  const reach = e.a * 1.75 + 2;
  const step = Math.max(1, Math.ceil((reach * 2) / maxSize));
  const sx = Math.max(0, Math.floor(e.cx - reach));
  const sy = Math.max(0, Math.floor(e.cy - reach));
  const dw = Math.max(1, Math.floor((Math.min(frameW, Math.ceil(e.cx + reach)) - sx) / step));
  const dh = Math.max(1, Math.floor((Math.min(frameH, Math.ceil(e.cy + reach)) - sy) / step));
  return { sx, sy, sw: dw * step, sh: dh * step, dw, dh, scale: 1 / step };
}

/**
 * Re-measures the dot in a tight, full-resolution crop. `guess` is the coarse ellipse expressed in
 * the crop's pixels. Each pixel counts by how inked it is, so the edge lands between pixels rather
 * than on them: tilt is read from the ellipse's proportions, and half a pixel of error there is
 * several degrees of wobble in the scene.
 */
export function refineEllipse(rgba: Uint8ClampedArray, w: number, h: number, guess: Ellipse): Ellipse | null {
  const c = Math.cos(guess.angle), s = Math.sin(guess.angle);
  const ia = 1 / guess.a, ib = 1 / guess.b;
  const lum = (i: number) => rgba[i * 4] * 0.299 + rgba[i * 4 + 1] * 0.587 + rgba[i * 4 + 2] * 0.114;

  /* ink level from the middle of the dot, paper level from a band just outside it */
  let inkSum = 0, inkN = 0, paperSum = 0, paperN = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x - guess.cx, dy = y - guess.cy;
      const u = (dx * c + dy * s) * ia, v = (-dx * s + dy * c) * ib;
      const r2 = u * u + v * v;
      if (r2 < 0.25) { inkSum += lum(y * w + x); inkN++; }
      else if (r2 > 1.82 && r2 < 2.56) { paperSum += lum(y * w + x); paperN++; }
    }
  }
  if (inkN < 4 || paperN < 8) return null;
  const inkLevel = inkSum / inkN, paperLevel = paperSum / paperN;
  const contrast = paperLevel - inkLevel;
  if (contrast < 24) return null;

  /* fully ink below t0, fully paper above t1, proportional across the edge between */
  const t0 = inkLevel + contrast * 0.3, t1 = inkLevel + contrast * 0.7;
  const k = 1 / (t1 - t0);
  let m = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x - guess.cx, dy = y - guess.cy;
      const u = (dx * c + dy * s) * ia, v = (-dx * s + dy * c) * ib;
      if (u * u + v * v > 2.1) continue;
      const g = lum(y * w + x);
      const wgt = g <= t0 ? 1 : g >= t1 ? 0 : (t1 - g) * k;
      if (wgt === 0) continue;
      m += wgt; sx += wgt * x; sy += wgt * y; sxx += wgt * x * x; syy += wgt * y * y; sxy += wgt * x * y;
    }
  }
  return ellipseFromMoments(m, sx, sy, sxx, syy, sxy);
}

/* ---------- pose: from the ellipse on screen to the circle in space ---------- */

/**
 * The two placements of a circle that project to this ellipse. There are always two: the same
 * outline fits a surface tilted towards you and one tilted away by the same amount. The caller
 * picks (see pickPose).
 *
 * `focal` and the principal point (px, py) are in the same pixels as the ellipse.
 */
export function solveCirclePose(e: Ellipse, focal: number, px: number, py: number): [CirclePose, CirclePose] | null {
  /* the ellipse as a conic x^T Q x = 0 on the image plane at z = 1 */
  const cx = (e.cx - px) / focal, cy = (e.cy - py) / focal;
  const a = e.a / focal, b = e.b / focal;
  const c = Math.cos(e.angle), s = Math.sin(e.angle);
  const A = (c * c) / (a * a) + (s * s) / (b * b);
  const B = c * s * (1 / (a * a) - 1 / (b * b));
  const C = (s * s) / (a * a) + (c * c) / (b * b);
  const D = -(A * cx + B * cy);
  const E = -(B * cx + C * cy);
  const F = A * cx * cx + 2 * B * cx * cy + C * cy * cy - 1;

  /* Q is also the cone of sight lines through the outline; its principal axes give the answer */
  const eig = eigenSymmetric3([A, B, D, B, C, E, D, E, F]);
  /* sort so l1 >= l2 > 0 > l3 (an ellipse's cone always has exactly one odd-signed axis) */
  const order = [0, 1, 2].sort((i, j) => eig.values[j] - eig.values[i]);
  let l1 = eig.values[order[0]], l2 = eig.values[order[1]], l3 = eig.values[order[2]];
  let v1 = eig.vectors[order[0]], v3 = eig.vectors[order[2]];
  if (l2 < 0) {
    /* two negative, one positive: flip the conic's sign */
    [l1, l2, l3] = [-l3, -l2, -l1];
    [v1, v3] = [v3, v1];
  }
  if (!(l1 > 0 && l2 > 0 && l3 < 0)) return null;

  const span = l1 - l3;
  const nx = Math.sqrt(Math.max(0, (l1 - l2) / span));
  const nz = Math.sqrt(Math.max(0, (l2 - l3) / span));
  const kx = Math.sqrt(Math.max(0, (-l3 * (l1 - l2)) / (l1 * span)));
  const kz = Math.sqrt(Math.max(0, (l1 * (l2 - l3)) / (-l3 * span)));

  const solve = (sign: number): CirclePose => {
    /* centre and normal in the cone's own axes (v1, v2, v3), then into camera space */
    let center: [number, number, number] = [
      v1[0] * sign * kx + v3[0] * kz,
      v1[1] * sign * kx + v3[1] * kz,
      v1[2] * sign * kx + v3[2] * kz,
    ];
    let normal: [number, number, number] = [
      -v1[0] * sign * nx + v3[0] * nz,
      -v1[1] * sign * nx + v3[1] * nz,
      -v1[2] * sign * nx + v3[2] * nz,
    ];
    if (center[2] < 0) {
      center = [-center[0], -center[1], -center[2]];
      normal = [-normal[0], -normal[1], -normal[2]];
    }
    if (normal[0] * center[0] + normal[1] * center[1] + normal[2] * center[2] > 0) {
      normal = [-normal[0], -normal[1], -normal[2]];
    }
    return { center, normal };
  };
  return [solve(1), solve(-1)];
}

/**
 * Chooses between the two placements. People hold the phone above a card on a table, or tip a card
 * in their hand back like a book, so the surface's far edge is towards the top of the screen: take
 * the placement whose normal points more "up" in the picture. `previous` adds stickiness so sensor
 * noise cannot flip the choice from frame to frame when the two are nearly level.
 */
export function pickPose(pair: [CirclePose, CirclePose], previous?: CirclePose | null): CirclePose {
  const [p, q] = pair;
  /* camera y points down the screen, so "up" is negative y */
  let lead = q.normal[1] - p.normal[1];
  if (previous) {
    const dot = (m: CirclePose) =>
      m.normal[0] * previous.normal[0] + m.normal[1] * previous.normal[1] + m.normal[2] * previous.normal[2];
    lead += (dot(p) - dot(q)) * 0.5;
  }
  return lead >= 0 ? p : q;
}

/** Eigenvalues and unit eigenvectors of a symmetric 3x3 matrix (row-major), by Jacobi rotations. */
function eigenSymmetric3(m: number[]): { values: number[]; vectors: number[][] } {
  const a = [
    [m[0], m[1], m[2]],
    [m[3], m[4], m[5]],
    [m[6], m[7], m[8]],
  ];
  const v = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  for (let sweep = 0; sweep < 24; sweep++) {
    const off = Math.abs(a[0][1]) + Math.abs(a[0][2]) + Math.abs(a[1][2]);
    if (off < 1e-15) break;
    for (let p = 0; p < 2; p++) {
      for (let q = p + 1; q < 3; q++) {
        if (Math.abs(a[p][q]) < 1e-300) continue;
        const theta = (a[q][q] - a[p][p]) / (2 * a[p][q]);
        const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < 3; k++) {
          const akp = a[k][p], akq = a[k][q];
          a[k][p] = c * akp - s * akq;
          a[k][q] = s * akp + c * akq;
        }
        for (let k = 0; k < 3; k++) {
          const apk = a[p][k], aqk = a[q][k];
          a[p][k] = c * apk - s * aqk;
          a[q][k] = s * apk + c * aqk;
        }
        for (let k = 0; k < 3; k++) {
          const vkp = v[k][p], vkq = v[k][q];
          v[k][p] = c * vkp - s * vkq;
          v[k][q] = s * vkp + c * vkq;
        }
      }
    }
  }
  return {
    values: [a[0][0], a[1][1], a[2][2]],
    vectors: [0, 1, 2].map((j) => [v[0][j], v[1][j], v[2][j]]),
  };
}
