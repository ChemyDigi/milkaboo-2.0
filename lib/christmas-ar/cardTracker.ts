/**
 * Card tracker: finds the printed Christmas card in a camera frame by its edges.
 *
 * The card is a pale rectangle with very little printed on it, so there is no artwork to recognise.
 * What it does have is a clean outline: four straight sides against whatever it is lying on. The
 * tracker grows a patch of "paper" outwards from where the visitor is aiming, checks that the patch
 * is a four-sided shape, measures each side to a fraction of a pixel, and turns the four corners
 * into the card's position and tilt.
 *
 * It needs all four sides of the card in the picture (a corner or two may be cut off), against
 * something darker than the card or a different colour: a table, a cloth, a hand.
 *
 * Everything here is plain arithmetic on pixel buffers: no DOM, no three.js. The engine feeds it pixels.
 */

export type Point = { x: number; y: number };

/** The card's corners in the frame, in reading order: top-left, top-right, bottom-right, bottom-left. */
export type CardCorners = [Point, Point, Point, Point];

export type CardPose = {
  /** card centre in camera space (x right, y down, z forward), in card widths */
  position: [number, number, number];
  /** unit vectors along the card's top edge (to its right), up its side (to its top), and out of its face */
  right: [number, number, number];
  up: [number, number, number];
  normal: [number, number, number];
  /** the card's height divided by its width, as measured in this frame */
  aspect: number;
};

/* ---------- 1. find the patch of paper and its four sides ---------- */

/** Paper in shadow may be this much darker than where the patch started and still count. */
const PAPER_FLOOR = 0.4;
/**
 * ...but it must be nearly as bright as the brightest thing within a few pixels of it. Inside the
 * card that is always more paper, shadow or not. Just outside the card it is the card itself, which
 * the background cannot match: so the card ends up ringed by pixels that fail, and the patch cannot
 * spill onto the table even when the table is quite pale.
 */
const PAPER_MATCH = 0.86;
const NEIGHBOURHOOD = 4;
const MIN_AREA_FRACTION = 0.02;
const MAX_AREA_FRACTION = 0.85;
/** height / width a card may measure */
const MIN_ASPECT = 0.56;
const MAX_ASPECT = 0.88;
/** Where to start looking: a grid over the middle of the frame, nearest the centre first. */
const SEEDS: [number, number][] = [];
for (let ring = 0; ring <= 3; ring++) {
  for (let gy = -ring; gy <= ring; gy++) {
    for (let gx = -ring; gx <= ring; gx++) {
      if (Math.max(Math.abs(gx), Math.abs(gy)) === ring) SEEDS.push([0.5 + gx * 0.1, 0.5 + gy * 0.1]);
    }
  }
}

export class CardDetector {
  private w = 0;
  private h = 0;
  private gray = new Uint8Array(0);
  /** 1 where a pixel is nearly colourless, as paper is */
  private pale = new Uint8Array(0);
  /** 0 untouched, otherwise the number of the patch that claimed the pixel */
  private patch = new Uint8Array(0);
  private stack = new Int32Array(0);
  /** 1 where a pixel could be paper: pale, and about as bright as anything near it */
  private paper = new Uint8Array(0);
  private rowMax = new Uint8Array(0);

  private resize(w: number, h: number) {
    if (w === this.w && h === this.h) return;
    this.w = w;
    this.h = h;
    this.gray = new Uint8Array(w * h);
    this.pale = new Uint8Array(w * h);
    this.patch = new Uint8Array(w * h);
    this.stack = new Int32Array(w * h);
    this.paper = new Uint8Array(w * h);
    this.rowMax = new Uint8Array(w * h);
  }

  /**
   * Looks for the card in a small RGBA frame (around 480 pixels on the long side). `focal` is the
   * lens's focal length in this frame's pixels (the lens is taken to look through the frame's centre).
   * `previous` is the last answer, if it is recent: it keeps the choice of top and bottom steady.
   */
  detect(rgba: Uint8ClampedArray, w: number, h: number, focal: number, previous: CardCorners | null): { corners: CardCorners; pose: CardPose } | null {
    this.resize(w, h);
    const { gray, pale, patch } = this;
    const n = w * h;
    for (let i = 0, p = 0; i < n; i++, p += 4) {
      const r = rgba[p], g = rgba[p + 1], b = rgba[p + 2];
      gray[i] = (r * 77 + g * 150 + b * 29) >> 8;
      const hi = r > g ? (r > b ? r : b) : g > b ? g : b;
      const lo = r < g ? (r < b ? r : b) : g < b ? g : b;
      /* white paper under any light is close to grey; wood and skin are not */
      pale[i] = (hi - lo) * 100 < hi * 30 + 1200 ? 1 : 0;
    }
    patch.fill(0);

    /* brightest value in each pixel's neighbourhood (along rows, then down columns), and from it, what could be paper */
    const { paper, rowMax } = this;
    for (let y = 0; y < h; y++) {
      const row = y * w;
      for (let x = 0; x < w; x++) {
        let m = 0;
        const x1 = x + NEIGHBOURHOOD < w ? x + NEIGHBOURHOOD : w - 1;
        for (let k = x - NEIGHBOURHOOD > 0 ? x - NEIGHBOURHOOD : 0; k <= x1; k++) if (gray[row + k] > m) m = gray[row + k];
        rowMax[row + x] = m;
      }
    }
    for (let y = 0; y < h; y++) {
      const y0 = y - NEIGHBOURHOOD > 0 ? y - NEIGHBOURHOOD : 0, y1 = y + NEIGHBOURHOOD < h ? y + NEIGHBOURHOOD : h - 1;
      for (let x = 0; x < w; x++) {
        let m = 0;
        for (let k = y0; k <= y1; k++) if (rowMax[k * w + x] > m) m = rowMax[k * w + x];
        const i = y * w + x;
        paper[i] = pale[i] === 1 && gray[i] >= m * PAPER_MATCH ? 1 : 0;
      }
    }

    let id = 0;
    for (const [fx, fy] of SEEDS) {
      const sx = Math.round(fx * (w - 1)), sy = Math.round(fy * (h - 1));
      const seed = sy * w + sx;
      if (patch[seed] !== 0 || paper[seed] === 0 || gray[seed] < 60) continue;
      if (++id > 250) break;
      const clockwise = this.grow(seed, id);
      if (!clockwise) continue;
      const corners = this.orient(clockwise, focal, previous);
      if (!corners) continue;
      const pose = solveCardPose(corners, focal, w / 2, h / 2);
      /* a postcard is between about 4:3 and 3:2. A banknote or a sheet of A4 seen whole is not. */
      if (pose && pose.aspect > MIN_ASPECT && pose.aspect < MAX_ASPECT) return { corners, pose };
    }
    return null;
  }

  /**
   * Puts four corners (clockwise from anywhere) into reading order. The long sides are the top and
   * bottom, and of the two ways round that leaves, the top is the side further from the visitor (higher
   * up the screen): that is how a card is held to be read, and it keeps the tall decorations behind the
   * card and the short ones in front, whichever way the card happens to be turned. Once chosen, the
   * answer sticks (`previous`) while the card stays in view, so turning the card does not flip the scene.
   */
  private orient(clockwise: Point[], focal: number, previous: CardCorners | null): CardCorners | null {
    const turned = (k: number): CardCorners => [clockwise[k % 4], clockwise[(k + 1) % 4], clockwise[(k + 2) % 4], clockwise[(k + 3) % 4]];
    const first = solveCardPose(turned(0), focal, this.w / 2, this.h / 2);
    if (!first) return null;
    /* if the measured "height" is the longer side, the card is a quarter-turn round from this guess */
    const k = first.aspect > 1 ? 1 : 0;
    const a = turned(k), b = turned(k + 2);
    if (previous) {
      const gap = (c: CardCorners) => Math.hypot(c[0].x - previous[0].x, c[0].y - previous[0].y);
      return gap(a) <= gap(b) ? a : b;
    }
    return a[0].y + a[1].y <= b[0].y + b[1].y ? a : b;
  }

  /** Floods outwards from a seed over everything that looks like the same sheet of paper, then tries to read it as a card. */
  private grow(seed: number, id: number): Point[] | null {
    const { w, h, gray, paper, patch, stack } = this;
    /* the paper's brightness here: the brightest of the seed's neighbourhood, so a printed line under the seed does not matter */
    const sx = seed % w, sy = (seed - sx) / w;
    let level = 0;
    for (let y = Math.max(0, sy - 3); y <= Math.min(h - 1, sy + 3); y++) {
      for (let x = Math.max(0, sx - 3); x <= Math.min(w - 1, sx + 3); x++) level = Math.max(level, gray[y * w + x]);
    }
    const floor = level * PAPER_FLOOR;

    let top = 0, area = 0, edge = false;
    let minX = w, maxX = 0, minY = h, maxY = 0;
    stack[top++] = seed;
    patch[seed] = id;
    while (top > 0) {
      const i = stack[--top];
      const x = i % w, y = (i - x) / w;
      area++;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) { edge = true; continue; }
      let j = i - 1;
      if (patch[j] === 0 && paper[j] === 1 && gray[j] >= floor) { patch[j] = id; stack[top++] = j; }
      j = i + 1;
      if (patch[j] === 0 && paper[j] === 1 && gray[j] >= floor) { patch[j] = id; stack[top++] = j; }
      j = i - w;
      if (patch[j] === 0 && paper[j] === 1 && gray[j] >= floor) { patch[j] = id; stack[top++] = j; }
      j = i + w;
      if (patch[j] === 0 && paper[j] === 1 && gray[j] >= floor) { patch[j] = id; stack[top++] = j; }
    }
    const frame = w * h;
    if (area < frame * MIN_AREA_FRACTION || area > frame * MAX_AREA_FRACTION) return null;

    /* the patch's outline, then the tightest convex shape round it: printing, a thumb or a pen only ever bite inwards */
    const outline: Point[] = [];
    for (let y = minY; y <= maxY; y++) {
      const row = y * w;
      for (let x = minX; x <= maxX; x++) {
        const i = row + x;
        if (patch[i] === id && (patch[i - 1] !== id || patch[i + 1] !== id || patch[i - w] !== id || patch[i + w] !== id)) outline.push({ x, y });
      }
    }
    const hull = convexHull(outline);
    if (hull.length < 4) return null;
    const hullArea = polygonArea(hull);
    /* a card fills its own outline; a sprawl of light table or an L-shaped gap does not */
    if (area < hullArea * 0.74) return null;

    /* a card that runs off the picture is still a card, as long as part of each side is in view */
    const rough = fourSides(hull, hullArea, edge ? { w, h } : null);
    if (!rough) return null;
    const corners = this.sharpen(rough, level);
    if (!corners) return null;
    const found = polygonArea(corners);
    if (found < hullArea * 0.85 || found > hullArea * (edge ? 1.8 : 1.3)) return null;
    /* corners may lie a little outside the picture, but not far: that is a guess, not a measurement */
    for (const c of corners) if (c.x < -w * 0.3 || c.y < -h * 0.3 || c.x > w * 1.3 || c.y > h * 1.3) return null;
    return corners;
  }

  /**
   * Re-measures each side where the brightness actually steps from paper to background, between
   * pixels, and returns the corners where the four refined sides meet. A thumb over an edge just
   * removes some of that side's measurements.
   */
  private sharpen(corners: Point[], paper: number): Point[] | null {
    const cx = (corners[0].x + corners[1].x + corners[2].x + corners[3].x) / 4;
    const cy = (corners[0].y + corners[1].y + corners[2].y + corners[3].y) / 4;
    const lines: Line[] = [];
    for (let s = 0; s < 4; s++) {
      const a = corners[s], b = corners[(s + 1) % 4];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      if (len < 12) return null;
      /* unit normal pointing into the card */
      let nx = -(b.y - a.y) / len, ny = (b.x - a.x) / len;
      if ((cx - a.x) * nx + (cy - a.y) * ny < 0) { nx = -nx; ny = -ny; }
      const samples = Math.max(12, Math.min(48, Math.round(len / 4)));
      const pts: Point[] = [];
      for (let k = 0; k < samples; k++) {
        const t = 0.08 + (0.84 * (k + 0.5)) / samples;
        const px = a.x + (b.x - a.x) * t, py = a.y + (b.y - a.y) * t;
        const inside = this.sample(px + nx * 4, py + ny * 4), outside = this.sample(px - nx * 4, py - ny * 4);
        if (inside < 0 || outside < 0 || inside - outside < Math.max(18, paper * 0.14)) continue;
        /* walk from outside to inside and find where the brightness crosses halfway */
        const mid = (inside + outside) / 2;
        let prev = outside;
        for (let d = -3.5; d <= 4; d += 0.5) {
          const v = this.sample(px + nx * d, py + ny * d);
          if (v >= mid && prev < mid) {
            const cross = d - 0.5 + (0.5 * (mid - prev)) / (v - prev);
            pts.push({ x: px + nx * cross, y: py + ny * cross });
            break;
          }
          prev = v;
        }
      }
      if (pts.length < samples * 0.4) return null;
      let line = fitLine(pts);
      /* drop what is clearly not on the edge (a fingertip, a shadow's rim) and fit again */
      for (let pass = 0; pass < 2; pass++) {
        const kept = pts.filter((p) => Math.abs(line.nx * p.x + line.ny * p.y - line.d) < (pass === 0 ? 1.5 : 0.8));
        if (kept.length < samples * 0.35) return null;
        line = fitLine(kept);
      }
      lines.push(line);
    }
    const out: Point[] = [];
    for (let s = 0; s < 4; s++) {
      const p = intersect(lines[(s + 3) % 4], lines[s]);
      if (!p) return null;
      out.push(p);
    }
    return isConvex(out) ? out : null;
  }

  /** Brightness at a sub-pixel position, or -1 off the frame. */
  private sample(x: number, y: number): number {
    const { w, h, gray } = this;
    if (x < 0 || y < 0 || x > w - 1.001 || y > h - 1.001) return -1;
    const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, i = y0 * w + x0;
    return (gray[i] * (1 - fx) + gray[i + 1] * fx) * (1 - fy) + (gray[i + w] * (1 - fx) + gray[i + w + 1] * fx) * fy;
  }
}

type Line = { nx: number; ny: number; d: number };

/** Best straight line through points, as nx*x + ny*y = d. */
function fitLine(pts: Point[]): Line {
  let mx = 0, my = 0;
  for (const p of pts) { mx += p.x; my += p.y; }
  mx /= pts.length;
  my /= pts.length;
  let xx = 0, yy = 0, xy = 0;
  for (const p of pts) { xx += (p.x - mx) ** 2; yy += (p.y - my) ** 2; xy += (p.x - mx) * (p.y - my); }
  /* the line runs along the direction the points are spread in */
  const angle = 0.5 * Math.atan2(2 * xy, xx - yy);
  const nx = -Math.sin(angle), ny = Math.cos(angle);
  return { nx, ny, d: nx * mx + ny * my };
}

function intersect(a: Line, b: Line): Point | null {
  const det = a.nx * b.ny - a.ny * b.nx;
  if (Math.abs(det) < 1e-6) return null;
  return { x: (a.d * b.ny - a.ny * b.d) / det, y: (a.nx * b.d - a.d * b.nx) / det };
}

/** Convex hull (Andrew's monotone chain). Returns the hull in order round the shape. */
function convexHull(points: Point[]): Point[] {
  const pts = points.slice().sort((a, b) => a.x - b.x || a.y - b.y);
  const cross = (o: Point, a: Point, b: Point) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower: Point[] = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper: Point[] = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  lower.pop();
  upper.pop();
  return lower.concat(upper);
}

function polygonArea(poly: Point[]): number {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    a += p.x * q.y - q.x * p.y;
  }
  return Math.abs(a) / 2;
}

function isConvex(poly: Point[]): boolean {
  let sign = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], c = poly[(i + 2) % poly.length];
    const z = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
    if (Math.abs(z) < 1e-9) continue;
    if (sign === 0) sign = Math.sign(z);
    else if (Math.sign(z) !== sign) return false;
  }
  return true;
}

/**
 * Reads a convex outline as a four-sided shape. The outline has hundreds of tiny steps, so first
 * smooth away every corner that barely changes the area, then keep the four longest sides: a short
 * fifth side is a corner hidden under a thumb, and extending its neighbours finds the real corner.
 * When the patch runs off the picture (`frame` given), the stretches of outline that are just the
 * picture's own border are not sides of anything and are left out.
 * Returns the four corners clockwise on screen.
 */
function fourSides(hull: Point[], hullArea: number, frame: { w: number; h: number } | null): Point[] | null {
  const poly = hull.slice();
  const tri = (i: number) => {
    const a = poly[(i + poly.length - 1) % poly.length], b = poly[i], c = poly[(i + 1) % poly.length];
    return Math.abs((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)) / 2;
  };
  while (poly.length > 4) {
    let least = 0, leastArea = Infinity;
    for (let i = 0; i < poly.length; i++) {
      const a = tri(i);
      if (a < leastArea) { leastArea = a; least = i; }
    }
    if (leastArea > hullArea * 0.004) break;
    poly.splice(least, 1);
  }
  if (poly.length < 4 || poly.length > 10) return null;

  const onBorder = (p: Point, q: Point) =>
    frame !== null &&
    ((p.x < 2 && q.x < 2) || (p.y < 2 && q.y < 2) || (p.x > frame.w - 3 && q.x > frame.w - 3) || (p.y > frame.h - 3 && q.y > frame.h - 3));
  const sides = poly
    .map((p, i) => {
      const q = poly[(i + 1) % poly.length];
      return { i, len: Math.hypot(q.x - p.x, q.y - p.y), line: fitLine([p, q]), border: onBorder(p, q) };
    })
    .filter((side) => !side.border);
  if (sides.length < 4) return null;
  const longest = sides.slice().sort((a, b) => b.len - a.len).slice(0, 4).sort((a, b) => a.i - b.i);
  /* four real sides, not three and a crumb of outline */
  if (longest.some((side) => side.len < 10)) return null;
  const corners: Point[] = [];
  for (let s = 0; s < 4; s++) {
    const p = intersect(longest[(s + 3) % 4].line, longest[s].line);
    if (!p) return null;
    corners.push(p);
  }
  if (!isConvex(corners)) return null;
  /* make the order clockwise as seen on screen (y runs downwards) */
  let twice = 0;
  for (let i = 0; i < 4; i++) twice += corners[i].x * corners[(i + 1) % 4].y - corners[(i + 1) % 4].x * corners[i].y;
  if (twice < 0) corners.reverse();
  /* opposite sides of a card seen in perspective differ, but not wildly */
  const len = (i: number) => Math.hypot(corners[(i + 1) % 4].x - corners[i].x, corners[(i + 1) % 4].y - corners[i].y);
  if (len(0) / len(2) > 3.2 || len(2) / len(0) > 3.2 || len(1) / len(3) > 3.2 || len(3) / len(1) > 3.2) return null;
  return corners;
}

/* ---------- 2. from four corners to a place in space ---------- */

/**
 * The 3x3 matrix taking card coordinates (u to the right, v up, both from -0.5 to 0.5) to frame
 * pixels, given the corners in reading order. Row-major.
 */
function homography(c: CardCorners): number[] | null {
  const src: [number, number][] = [[-0.5, 0.5], [0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]];
  /* eight equations in the eight unknowns of the matrix (its last entry fixed at 1) */
  const m: number[][] = [];
  for (let i = 0; i < 4; i++) {
    const [u, v] = src[i];
    const { x, y } = c[i];
    m.push([u, v, 1, 0, 0, 0, -u * x, -v * x, x]);
    m.push([0, 0, 0, u, v, 1, -u * y, -v * y, y]);
  }
  for (let col = 0; col < 8; col++) {
    let pivot = col;
    for (let r = col + 1; r < 8; r++) if (Math.abs(m[r][col]) > Math.abs(m[pivot][col])) pivot = r;
    if (Math.abs(m[pivot][col]) < 1e-10) return null;
    [m[col], m[pivot]] = [m[pivot], m[col]];
    for (let r = 0; r < 8; r++) {
      if (r === col) continue;
      const k = m[r][col] / m[col][col];
      for (let j = col; j < 9; j++) m[r][j] -= k * m[col][j];
    }
  }
  const h = m.map((row, i) => row[8] / row[i]);
  return [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1];
}

/**
 * Where the card is, from its corners in reading order. `focal` and the principal point (px, py)
 * are in the same pixels as the corners. The card's proportions are not assumed: they fall out of
 * the measurement, so the scene always sits exactly on the four corners that were seen.
 */
export function solveCardPose(corners: CardCorners, focal: number, px: number, py: number): CardPose | null {
  const h = homography(corners);
  if (!h) return null;
  /* undo the lens: each column becomes a direction in camera space */
  const col = (i: number): [number, number, number] => [(h[i] - px * h[6 + i]) / focal, (h[3 + i] - py * h[6 + i]) / focal, h[6 + i]];
  let g1 = col(0), g2 = col(1), g3 = col(2);
  if (g3[2] < 0) { g1 = neg(g1); g2 = neg(g2); g3 = neg(g3); }
  const width = Math.hypot(...g1), height = Math.hypot(...g2);
  if (!(width > 1e-9 && height > 1e-9)) return null;
  const right = scale(g1, 1 / width);
  const normal = normalise(cross(right, scale(g2, 1 / height)));
  /* square the axes up: with a slightly wrong lens guess the two measured edges are not quite perpendicular */
  const up = cross(normal, right);
  return { position: scale(g3, 1 / width), right, up, normal, aspect: height / width };
}

type V3 = [number, number, number];
const neg = (a: V3): V3 => [-a[0], -a[1], -a[2]];
const scale = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const normalise = (a: V3): V3 => scale(a, 1 / (Math.hypot(...a) || 1));
