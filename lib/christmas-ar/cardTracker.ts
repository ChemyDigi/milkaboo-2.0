/**
 * Card tracker: finds and locks onto the printed Christmas card in a camera frame by its edges.
 *
 * Two-stage pipeline:
 * 1. Fast temporal edge tracking: when the card was seen recently, searches perpendicular to each
 *    of the four predicted sides using luminance + colour contrast against the sampled paper
 *    interior, fits each side with RANSAC + trimmed PCA (immune to fingers, shadows, or a bright
 *    surface touching part of an edge), and refines the 6-DoF pose via damped Gauss-Newton PnP.
 * 2. Multi-candidate full-frame acquisition: when searching or re-acquiring, floods pale local-peak
 *    paper patches from prior + grid seeds, scores candidates, refines edges to sub-pixel accuracy,
 *    and picks the strongest match.
 *
 * Also samples the card's paper RGB each frame so the 3D scene can match room lighting warmth.
 * Pure pixel-buffer arithmetic: no DOM, no three.js.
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
  /** the card's height divided by its width, as measured from the raw homography in this frame */
  aspect: number;
  /** RMS corner reprojection error in search-frame pixels */
  reprojError: number;
};

export type CardLightSample = {
  /** normalised white-paper RGB (0..1) sampled inside the card */
  r: number;
  g: number;
  b: number;
  /** perceived brightness (0..1) */
  luma: number;
};

export type DetectionResult = {
  corners: CardCorners;
  pose: CardPose;
  mode: "tracked" | "detected";
  confidence: number;
  light: CardLightSample;
};

/* ---------- constants ---------- */

/** Paper in shadow may be this much darker than where the patch started and still count. */
const PAPER_FLOOR = 0.38;
/** Local brightness match ratio for full-frame paper segmentation. */
const PAPER_MATCH = 0.84;
const NEIGHBOURHOOD = 4;
const MIN_AREA_FRACTION = 0.015;
const MAX_AREA_FRACTION = 0.88;
/** height / width a card may measure */
const MIN_ASPECT = 0.5;
const MAX_ASPECT = 0.92;

/** Grid of seeds over the frame, nearest the centre first. */
const SEEDS: [number, number][] = [];
for (let ring = 0; ring <= 4; ring++) {
  for (let gy = -ring; gy <= ring; gy++) {
    for (let gx = -ring; gx <= ring; gx++) {
      if (Math.max(Math.abs(gx), Math.abs(gy)) === ring) {
        const fx = 0.5 + gx * 0.095;
        const fy = 0.5 + gy * 0.095;
        if (fx >= 0.1 && fx <= 0.9 && fy >= 0.1 && fy <= 0.9) SEEDS.push([fx, fy]);
      }
    }
  }
}

export class CardDetector {
  private w = 0;
  private h = 0;
  private rgba: Uint8ClampedArray = new Uint8ClampedArray(0);
  private gray = new Uint8Array(0);
  private pale = new Uint8Array(0);
  private patch = new Uint8Array(0);
  private stack = new Int32Array(0);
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
   * Finds or tracks the card in a downscaled RGBA frame.
   * `previous` is the last confirmed corners (if recent), enabling fast sub-pixel edge tracking.
   * `lockedAspect` is the card's settled height/width ratio once stable, used by PnP refinement.
   */
  detect(
    rgba: Uint8ClampedArray,
    w: number,
    h: number,
    focal: number,
    previous: CardCorners | null,
    lockedAspect: number | null = null,
  ): DetectionResult | null {
    this.resize(w, h);
    this.rgba = rgba;
    const { gray, pale } = this;
    const n = w * h;
    for (let i = 0, p = 0; i < n; i++, p += 4) {
      const r = rgba[p], g = rgba[p + 1], b = rgba[p + 2];
      gray[i] = (r * 77 + g * 150 + b * 29) >> 8;
      const hi = r > g ? (r > b ? r : b) : g > b ? g : b;
      const lo = r < g ? (r < b ? r : b) : g < b ? g : b;
      /* generous warm-light tolerance so white paper under tungsten / festive lighting still passes */
      pale[i] = (hi - lo) * 100 < hi * 42 + 1800 ? 1 : 0;
    }

    const px = (w - 1) / 2;
    const py = (h - 1) / 2;

    /* Stage 1: fast temporal edge lock from previous frame */
    if (previous) {
      const tracked = this.trackFromPrevious(previous, focal, px, py, lockedAspect);
      if (tracked) return tracked;
    }

    /* Stage 2: full-frame multi-candidate paper detection */
    return this.detectFullFrame(focal, px, py, previous, lockedAspect);
  }

  /* ---------- Stage 1: fast temporal edge tracking ---------- */

  private trackFromPrevious(
    prev: CardCorners,
    focal: number,
    px: number,
    py: number,
    lockedAspect: number | null,
  ): DetectionResult | null {
    const { w, h } = this;
    const paperRef = this.samplePaperInterior(prev);
    if (!paperRef || paperRef.luma < 52 || paperRef.paleRatio < 0.45) return null;

    const refined = this.refineEdges(prev, paperRef, true);
    if (!refined) return null;
    const { corners, edgeScore } = refined;

    /* verify geometric sanity */
    if (!isConvex(corners)) return null;
    const area = polygonArea(corners);
    const frame = w * h;
    if (area < frame * MIN_AREA_FRACTION || area > frame * MAX_AREA_FRACTION) return null;
    for (const c of corners) {
      if (c.x < -w * 0.35 || c.y < -h * 0.35 || c.x > w * 1.35 || c.y > h * 1.35) return null;
    }

    /* guard against sudden jumps onto unrelated background lines */
    const maxJump = Math.max(w, h) * 0.16;
    const diag = Math.hypot(prev[2].x - prev[0].x, prev[2].y - prev[0].y);
    const allowed = Math.min(maxJump, Math.max(18, diag * 0.25));
    for (let i = 0; i < 4; i++) {
      if (Math.hypot(corners[i].x - prev[i].x, corners[i].y - prev[i].y) > allowed) return null;
    }

    /* verify interior of the newly tracked quad is genuinely pale paper */
    const postPaper = this.samplePaperInterior(corners);
    if (!postPaper || postPaper.luma < 50 || postPaper.paleRatio < 0.5) return null;

    const pose = solveCardPose(corners, focal, px, py, lockedAspect);
    if (!pose) return null;
    if (pose.aspect < MIN_ASPECT * 0.9 || pose.aspect > MAX_ASPECT * 1.08) return null;
    if (pose.reprojError > 7.5) return null;

    return {
      corners,
      pose,
      mode: "tracked",
      confidence: Math.min(1, edgeScore),
      light: { r: postPaper.r / 255, g: postPaper.g / 255, b: postPaper.b / 255, luma: postPaper.luma / 255 },
    };
  }

  /* ---------- Stage 2: full-frame paper segmentation & multi-candidate scoring ---------- */

  private detectFullFrame(
    focal: number,
    px: number,
    py: number,
    previous: CardCorners | null,
    lockedAspect: number | null,
  ): DetectionResult | null {
    const { w, h, gray, pale, patch, paper, rowMax } = this;
    patch.fill(0);

    for (let y = 0; y < h; y++) {
      const row = y * w;
      for (let x = 0; x < w; x++) {
        let m = 0;
        const x1 = x + NEIGHBOURHOOD < w ? x + NEIGHBOURHOOD : w - 1;
        for (let k = x - NEIGHBOURHOOD > 0 ? x - NEIGHBOURHOOD : 0; k <= x1; k++) {
          if (gray[row + k] > m) m = gray[row + k];
        }
        rowMax[row + x] = m;
      }
    }
    for (let y = 0; y < h; y++) {
      const y0 = y - NEIGHBOURHOOD > 0 ? y - NEIGHBOURHOOD : 0;
      const y1 = y + NEIGHBOURHOOD < h ? y + NEIGHBOURHOOD : h - 1;
      for (let x = 0; x < w; x++) {
        let m = 0;
        for (let k = y0; k <= y1; k++) if (rowMax[k * w + x] > m) m = rowMax[k * w + x];
        const i = y * w + x;
        paper[i] = pale[i] === 1 && gray[i] >= m * PAPER_MATCH ? 1 : 0;
      }
    }

    /* build prioritized seed list: previous card centre/quarters first when re-acquiring */
    const seedIndices: number[] = [];
    if (previous) {
      const cx = (previous[0].x + previous[1].x + previous[2].x + previous[3].x) / 4;
      const cy = (previous[0].y + previous[1].y + previous[2].y + previous[3].y) / 4;
      const pts: Point[] = [{ x: cx, y: cy }];
      for (const c of previous) pts.push({ x: (cx + c.x) * 0.5, y: (cy + c.y) * 0.5 });
      for (const p of pts) {
        const sx = Math.round(p.x), sy = Math.round(p.y);
        if (sx >= 1 && sx < w - 1 && sy >= 1 && sy < h - 1) seedIndices.push(sy * w + sx);
      }
    }
    for (const [fx, fy] of SEEDS) {
      const sx = Math.round(fx * (w - 1)), sy = Math.round(fy * (h - 1));
      seedIndices.push(sy * w + sx);
    }

    let id = 0;
    let best: { result: DetectionResult; score: number } | null = null;
    let candidatesChecked = 0;

    for (const seed of seedIndices) {
      if (patch[seed] !== 0 || paper[seed] === 0 || gray[seed] < 55) continue;
      if (++id > 250) break;
      const grown = this.grow(seed, id);
      if (!grown) continue;
      const oriented = this.orient(grown.corners, focal, px, py, previous);
      if (!oriented) continue;
      const pose = solveCardPose(oriented, focal, px, py, lockedAspect);
      if (!pose || pose.aspect < MIN_ASPECT || pose.aspect > MAX_ASPECT) continue;

      const lightInfo = this.samplePaperInterior(oriented);
      if (!lightInfo || lightInfo.paleRatio < 0.45) continue;

      /* score candidate: edge quality, rectangularity, aspect plausibility, and proximity to prior or centre */
      const cx = (oriented[0].x + oriented[1].x + oriented[2].x + oriented[3].x) / 4;
      const cy = (oriented[0].y + oriented[1].y + oriented[2].y + oriented[3].y) / 4;
      const aspectFit = 1 - Math.min(1, Math.abs(pose.aspect - 0.71) / 0.3);
      let proximity = 1 - Math.hypot((cx - px) / w, (cy - py) / h);
      if (previous) {
        const prevDist =
          (Math.hypot(oriented[0].x - previous[0].x, oriented[0].y - previous[0].y) +
            Math.hypot(oriented[1].x - previous[1].x, oriented[1].y - previous[1].y) +
            Math.hypot(oriented[2].x - previous[2].x, oriented[2].y - previous[2].y) +
            Math.hypot(oriented[3].x - previous[3].x, oriented[3].y - previous[3].y)) /
          (4 * Math.hypot(w, h));
        proximity = Math.max(0, 1 - prevDist * 3.5) * 1.4;
      }
      const score = grown.edgeScore * 0.4 + grown.fill * 0.25 + aspectFit * 0.15 + proximity * 0.2;

      const result: DetectionResult = {
        corners: oriented,
        pose,
        mode: "detected",
        confidence: Math.min(1, grown.edgeScore),
        light: { r: lightInfo.r / 255, g: lightInfo.g / 255, b: lightInfo.b / 255, luma: lightInfo.luma / 255 },
      };
      if (!best || score > best.score) best = { result, score };
      if (++candidatesChecked >= 5) break;
    }

    return best ? best.result : null;
  }

  /**
   * Puts four clockwise corners into reading order (TL, TR, BR, BL).
   * When `previous` exists, compares ALL four cyclic rotations against `previous` so a steep
   * perspective tilt can never cause a 90° or 180° flip.
   */
  private orient(
    clockwise: Point[],
    focal: number,
    px: number,
    py: number,
    previous: CardCorners | null,
  ): CardCorners | null {
    const turned = (k: number): CardCorners => [
      clockwise[k % 4],
      clockwise[(k + 1) % 4],
      clockwise[(k + 2) % 4],
      clockwise[(k + 3) % 4],
    ];
    if (previous) {
      let best: CardCorners = turned(0);
      let bestCost = Infinity;
      for (let k = 0; k < 4; k++) {
        const c = turned(k);
        let cost = 0;
        for (let i = 0; i < 4; i++) cost += Math.hypot(c[i].x - previous[i].x, c[i].y - previous[i].y);
        if (cost < bestCost) {
          bestCost = cost;
          best = c;
        }
      }
      return best;
    }
    const first = solveCardPose(turned(0), focal, px, py, null);
    if (!first) return null;
    const k = first.aspect > 1 ? 1 : 0;
    const a = turned(k), b = turned(k + 2);
    return a[0].y + a[1].y <= b[0].y + b[1].y ? a : b;
  }

  /** Floods outwards from a seed over paper-like pixels, extracts convex quad, and refines edges. */
  private grow(seed: number, id: number): { corners: CardCorners; edgeScore: number; fill: number } | null {
    const { w, h, gray, paper, patch, stack } = this;
    const sx = seed % w, sy = (seed - sx) / w;
    let level = 0;
    for (let y = Math.max(0, sy - 3); y <= Math.min(h - 1, sy + 3); y++) {
      for (let x = Math.max(0, sx - 3); x <= Math.min(w - 1, sx + 3); x++) {
        const v = gray[y * w + x];
        if (v > level) level = v;
      }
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

    const outline: Point[] = [];
    for (let y = minY; y <= maxY; y++) {
      const row = y * w;
      for (let x = minX; x <= maxX; x++) {
        const i = row + x;
        if (
          patch[i] === id &&
          (patch[i - 1] !== id || patch[i + 1] !== id || patch[i - w] !== id || patch[i + w] !== id)
        ) {
          outline.push({ x, y });
        }
      }
    }
    const hull = convexHull(outline);
    if (hull.length < 4) return null;
    const hullArea = polygonArea(hull);
    const fill = area / Math.max(1, hullArea);
    if (fill < 0.72) return null;

    const rough = fourSides(hull, hullArea, edge ? { w, h } : null);
    if (!rough) return null;

    const paperRef = this.samplePaperInterior(rough as CardCorners) ?? {
      r: level,
      g: level,
      b: level,
      luma: level,
      paleRatio: 1,
    };
    const refined = this.refineEdges(rough as CardCorners, paperRef, false);
    if (!refined) return null;
    const { corners, edgeScore } = refined;

    const found = polygonArea(corners);
    if (found < hullArea * 0.82 || found > hullArea * (edge ? 1.9 : 1.35)) return null;
    for (const c of corners) {
      if (c.x < -w * 0.35 || c.y < -h * 0.35 || c.x > w * 1.35 || c.y > h * 1.35) return null;
    }
    return { corners, edgeScore, fill };
  }

  /**
   * Samples the card's paper colour and pale-pixel ratio on a 5×5 inset grid inside the quad.
   * Uses the 75th percentile brightness so printed text/lines inside the card are ignored.
   */
  private samplePaperInterior(
    corners: CardCorners,
  ): { r: number; g: number; b: number; luma: number; paleRatio: number } | null {
    const { w, h, rgba, gray, pale } = this;
    const samples: { r: number; g: number; b: number; luma: number }[] = [];
    let paleHits = 0;
    let total = 0;

    for (let gy = 0; gy < 5; gy++) {
      const v = 0.16 + gy * 0.17;
      for (let gx = 0; gx < 5; gx++) {
        const u = 0.16 + gx * 0.17;
        /* bilinear interpolation inside the quad (TL, TR, BR, BL) */
        const topX = corners[0].x + (corners[1].x - corners[0].x) * u;
        const topY = corners[0].y + (corners[1].y - corners[0].y) * u;
        const botX = corners[3].x + (corners[2].x - corners[3].x) * u;
        const botY = corners[3].y + (corners[2].y - corners[3].y) * u;
        const x = Math.round(topX + (botX - topX) * v);
        const y = Math.round(topY + (botY - topY) * v);
        if (x < 0 || y < 0 || x >= w || y >= h) continue;
        total++;
        const idx = y * w + x;
        if (pale[idx] === 1) paleHits++;
        const p = idx * 4;
        samples.push({ r: rgba[p], g: rgba[p + 1], b: rgba[p + 2], luma: gray[idx] });
      }
    }
    if (total < 6 || samples.length < 6) return null;
    samples.sort((a, b) => a.luma - b.luma);
    /* average upper-middle quartile (60%..90%) to represent clean unprinted paper */
    const lo = Math.floor(samples.length * 0.55);
    const hi = Math.max(lo + 1, Math.floor(samples.length * 0.92));
    let sr = 0, sg = 0, sb = 0, sl = 0;
    for (let i = lo; i < hi; i++) {
      sr += samples[i].r;
      sg += samples[i].g;
      sb += samples[i].b;
      sl += samples[i].luma;
    }
    const count = hi - lo;
    return { r: sr / count, g: sg / count, b: sb / count, luma: sl / count, paleRatio: paleHits / total };
  }

  /**
   * Sub-pixel edge refiner using combined luminance + colour contrast along inward normals,
   * parabolic peak interpolation, and RANSAC + trimmed PCA line fitting.
   * When `wideSearch` is true (temporal tracking), searches a broader band around each predicted side.
   */
  private refineEdges(
    corners: CardCorners,
    paperRef: { r: number; g: number; b: number; luma: number },
    wideSearch: boolean,
  ): { corners: CardCorners; edgeScore: number } | null {
    const cx = (corners[0].x + corners[1].x + corners[2].x + corners[3].x) / 4;
    const cy = (corners[0].y + corners[1].y + corners[2].y + corners[3].y) / 4;
    const lines: Line[] = [];
    let scoreSum = 0;

    const minContrast = Math.max(15, paperRef.luma * 0.12);
    const paperMinLuma = paperRef.luma * 0.48;

    for (let s = 0; s < 4; s++) {
      const a = corners[s], b = corners[(s + 1) % 4];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      if (len < 12) return null;

      /* unit normal pointing into the card */
      let nx = -(b.y - a.y) / len, ny = (b.x - a.x) / len;
      if ((cx - a.x) * nx + (cy - a.y) * ny < 0) { nx = -nx; ny = -ny; }

      const samples = Math.max(16, Math.min(54, Math.round(len / 3.2)));
      const radius = wideSearch ? Math.max(10, Math.min(22, Math.round(len * 0.13))) : 6;
      const pts: WeightedPoint[] = [];

      for (let k = 0; k < samples; k++) {
        const t = 0.06 + (0.88 * (k + 0.5)) / samples;
        const px = a.x + (b.x - a.x) * t;
        const py = a.y + (b.y - a.y) * t;

        /* scan perpendicular to the edge for the strongest outside->paper gradient peak */
        let bestD = 0;
        let bestScore = 0;
        let prevG = 0;
        let bestPrevG = 0;
        let bestNextG = 0;
        let captureNext = false;

        for (let d = -radius; d <= radius; d++) {
          const g = this.edgeGradient(px + nx * d, py + ny * d, nx, ny, paperRef, paperMinLuma);
          if (captureNext) {
            bestNextG = g;
            captureNext = false;
          }
          /* gentle proximity preference keeps the edge from hopping onto nearby parallel lines (e.g. laptop bezel) */
          const prior = wideSearch ? 1 - 0.22 * (Math.abs(d) / (radius + 1)) : 1 - 0.1 * (Math.abs(d) / (radius + 1));
          const weighted = g * prior;
          if (weighted > bestScore) {
            bestScore = weighted;
            bestD = d;
            bestPrevG = prevG;
            bestNextG = g;
            captureNext = true;
          }
          prevG = g;
        }

        if (bestScore < minContrast) continue;

        /* parabolic sub-pixel peak refinement around bestD */
        const gCenter = this.edgeGradient(px + nx * bestD, py + ny * bestD, nx, ny, paperRef, paperMinLuma);
        const denom = bestPrevG - 2 * gCenter + bestNextG;
        let offset = 0;
        if (denom < -1e-3) {
          offset = Math.max(-0.5, Math.min(0.5, (0.5 * (bestPrevG - bestNextG)) / denom));
        }
        const finalD = bestD + offset;
        pts.push({ x: px + nx * finalD, y: py + ny * finalD, w: bestScore });
      }

      const minPts = Math.max(6, Math.floor(samples * (wideSearch ? 0.28 : 0.34)));
      if (pts.length < minPts) return null;

      const fitted = fitLineRobust(pts, minPts);
      if (!fitted) return null;
      lines.push(fitted.line);
      scoreSum += fitted.inlierRatio;
    }

    const out: Point[] = [];
    for (let s = 0; s < 4; s++) {
      const p = intersect(lines[(s + 3) % 4], lines[s]);
      if (!p) return null;
      out.push(p);
    }
    if (!isConvex(out)) return null;

    /* ensure clockwise winding on screen */
    let twice = 0;
    for (let i = 0; i < 4; i++) twice += out[i].x * out[(i + 1) % 4].y - out[(i + 1) % 4].x * out[i].y;
    if (twice < 0) out.reverse();

    /* reject extreme aspect distortion */
    const sideLen = (i: number) => Math.hypot(out[(i + 1) % 4].x - out[i].x, out[(i + 1) % 4].y - out[i].y);
    if (
      sideLen(0) / sideLen(2) > 3.2 ||
      sideLen(2) / sideLen(0) > 3.2 ||
      sideLen(1) / sideLen(3) > 3.2 ||
      sideLen(3) / sideLen(1) > 3.2
    ) {
      return null;
    }

    return { corners: out as CardCorners, edgeScore: scoreSum / 4 };
  }

  /**
   * Directional paper-edge strength at (x, y) along inward normal (nx, ny).
   * Validates that (+3*n) is white card paper and (-3*n) is darker or differently coloured,
   * then scores by the tight (±1px) bilinear gradient so the peak sits precisely on the step edge.
   */
  private edgeGradient(
    x: number,
    y: number,
    nx: number,
    ny: number,
    paperRef: { r: number; g: number; b: number; luma: number },
    paperMinLuma: number,
  ): number {
    const ix = x + nx * 3, iy = y + ny * 3;
    const ox = x - nx * 3, oy = y - ny * 3;
    const { w, h, rgba, gray } = this;
    if (ix < 1 || iy < 1 || ix >= w - 2 || iy >= h - 2 || ox < 1 || oy < 1 || ox >= w - 2 || oy >= h - 2) return 0;

    const inIdx = (iy | 0) * w + (ix | 0);
    const inLuma = gray[inIdx];
    if (inLuma < paperMinLuma) return 0;

    const inP = inIdx * 4;
    const ir = rgba[inP], ig = rgba[inP + 1], ib = rgba[inP + 2];
    const paperMatchErr = (Math.abs(ir - paperRef.r) + Math.abs(ig - paperRef.g) + Math.abs(ib - paperRef.b)) / 3;
    if (paperMatchErr > 62) return 0;

    const outIdx = (oy | 0) * w + (ox | 0);
    const outLuma = gray[outIdx];
    const outP = outIdx * 4;
    const or = rgba[outP], og = rgba[outP + 1], ob = rgba[outP + 2];

    const lumaDiff = inLuma - outLuma;
    const colorDiff = (Math.abs(ir - or) + Math.abs(ig - og) + Math.abs(ib - ob)) / 3;
    if (lumaDiff < -18) return 0;
    const stepContrast = Math.max(0, lumaDiff) + colorDiff * 0.45;
    if (stepContrast < 12) return 0;

    /* tight ±1px bilinear derivative localizes the exact edge centre without a plateau */
    const localIn = this.sampleGray(x + nx, y + ny);
    const localOut = this.sampleGray(x - nx, y - ny);
    const localGrad = Math.max(0, localIn - localOut);
    const localColor = this.sampleColorDiff(x + nx, y + ny, x - nx, y - ny);
    const sharp = localGrad + localColor * 0.35;

    const paperWeight = 1 - paperMatchErr / 92;
    return (sharp * 0.72 + stepContrast * 0.28) * paperWeight;
  }

  private sampleGray(x: number, y: number): number {
    const { w, h, gray } = this;
    if (x < 0 || y < 0 || x > w - 1.001 || y > h - 1.001) return 0;
    const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, i = y0 * w + x0;
    return (gray[i] * (1 - fx) + gray[i + 1] * fx) * (1 - fy) + (gray[i + w] * (1 - fx) + gray[i + w + 1] * fx) * fy;
  }

  private sampleColorDiff(ax: number, ay: number, bx: number, by: number): number {
    const { w, h, rgba } = this;
    if (ax < 0 || ay < 0 || ax >= w - 1 || ay >= h - 1 || bx < 0 || by < 0 || bx >= w - 1 || by >= h - 1) return 0;
    const pa = ((ay | 0) * w + (ax | 0)) * 4;
    const pb = ((by | 0) * w + (bx | 0)) * 4;
    return (Math.abs(rgba[pa] - rgba[pb]) + Math.abs(rgba[pa + 1] - rgba[pb + 1]) + Math.abs(rgba[pa + 2] - rgba[pb + 2])) / 3;
  }
}

/* ---------- robust line fitting (deterministic RANSAC + weighted PCA) ---------- */

type Line = { nx: number; ny: number; d: number };
type WeightedPoint = { x: number; y: number; w: number };

function fitLineRobust(pts: WeightedPoint[], minInliers: number): { line: Line; inlierRatio: number } | null {
  const n = pts.length;
  if (n < 2) return null;

  /* deterministic RANSAC over well-spaced point pairs (handles fingers, shadows, touching bright objects) */
  let bestLine: Line | null = null;
  let bestScore = -1;
  const stride = Math.max(1, Math.floor(n / 10));
  const half = Math.max(1, Math.floor(n / 2));

  for (let i = 0; i < n; i += stride) {
    for (let j = i + Math.max(2, Math.floor(half * 0.5)); j < n; j += stride) {
      const a = pts[i], b = pts[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const len = Math.hypot(dx, dy);
      if (len < 6) continue;
      const nx = -dy / len, ny = dx / len;
      const d = nx * a.x + ny * a.y;
      let score = 0;
      for (let k = 0; k < n; k++) {
        const dist = Math.abs(nx * pts[k].x + ny * pts[k].y - d);
        if (dist < 1.8) score += (1.8 - dist) * (0.5 + pts[k].w * 0.01);
      }
      if (score > bestScore) {
        bestScore = score;
        bestLine = { nx, ny, d };
      }
    }
  }

  let line = bestLine ?? fitLineWeighted(pts);
  let kept = pts;
  for (let pass = 0; pass < 2; pass++) {
    const thresh = pass === 0 ? 1.8 : 0.95;
    kept = pts.filter((p) => Math.abs(line.nx * p.x + line.ny * p.y - line.d) < thresh);
    if (kept.length < minInliers) return null;
    line = fitLineWeighted(kept);
  }
  return { line, inlierRatio: kept.length / n };
}

function fitLineWeighted(pts: WeightedPoint[]): Line {
  let mx = 0, my = 0, sw = 0;
  for (const p of pts) {
    const w = p.w > 0 ? p.w : 1;
    mx += p.x * w;
    my += p.y * w;
    sw += w;
  }
  mx /= sw;
  my /= sw;
  let xx = 0, yy = 0, xy = 0;
  for (const p of pts) {
    const w = p.w > 0 ? p.w : 1;
    const dx = p.x - mx, dy = p.y - my;
    xx += w * dx * dx;
    yy += w * dy * dy;
    xy += w * dx * dy;
  }
  const angle = 0.5 * Math.atan2(2 * xy, xx - yy);
  const nx = -Math.sin(angle), ny = Math.cos(angle);
  return { nx, ny, d: nx * mx + ny * my };
}

function fitLine(pts: Point[]): Line {
  let mx = 0, my = 0;
  for (const p of pts) { mx += p.x; my += p.y; }
  mx /= pts.length;
  my /= pts.length;
  let xx = 0, yy = 0, xy = 0;
  for (const p of pts) {
    xx += (p.x - mx) ** 2;
    yy += (p.y - my) ** 2;
    xy += (p.x - mx) * (p.y - my);
  }
  const angle = 0.5 * Math.atan2(2 * xy, xx - yy);
  const nx = -Math.sin(angle), ny = Math.cos(angle);
  return { nx, ny, d: nx * mx + ny * my };
}

function intersect(a: Line, b: Line): Point | null {
  const det = a.nx * b.ny - a.ny * b.nx;
  if (Math.abs(det) < 1e-6) return null;
  return { x: (a.d * b.ny - a.ny * b.d) / det, y: (a.nx * b.d - a.d * b.nx) / det };
}

/* ---------- polygon geometry helpers ---------- */

function convexHull(points: Point[]): Point[] {
  const pts = points.slice().sort((a, b) => a.x - b.x || a.y - b.y);
  const cross2 = (o: Point, a: Point, b: Point) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower: Point[] = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross2(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper: Point[] = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross2(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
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
  if (longest.some((side) => side.len < 10)) return null;
  const corners: Point[] = [];
  for (let s = 0; s < 4; s++) {
    const p = intersect(longest[(s + 3) % 4].line, longest[s].line);
    if (!p) return null;
    corners.push(p);
  }
  if (!isConvex(corners)) return null;
  let twice = 0;
  for (let i = 0; i < 4; i++) twice += corners[i].x * corners[(i + 1) % 4].y - corners[(i + 1) % 4].x * corners[i].y;
  if (twice < 0) corners.reverse();
  const len = (i: number) => Math.hypot(corners[(i + 1) % 4].x - corners[i].x, corners[(i + 1) % 4].y - corners[i].y);
  if (len(0) / len(2) > 3.2 || len(2) / len(0) > 3.2 || len(1) / len(3) > 3.2 || len(3) / len(1) > 3.2) return null;
  return corners;
}

/* ---------- homography + symmetric orthonormalization + 6-DoF Gauss-Newton PnP ---------- */

function homography(c: CardCorners): number[] | null {
  const src: [number, number][] = [[-0.5, 0.5], [0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]];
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
 * Solves the card's 3D pose from its four image corners using homography initialization,
 * symmetric polar orthonormalization, and damped 6-DoF Gauss-Newton PnP refinement so all four
 * 3D corners reproject tightly onto the observed corners.
 */
export function solveCardPose(
  corners: CardCorners,
  focal: number,
  px: number,
  py: number,
  lockedAspect: number | null = null,
): CardPose | null {
  const h = homography(corners);
  if (!h) return null;
  const col = (i: number): V3 => [(h[i] - px * h[6 + i]) / focal, (h[3 + i] - py * h[6 + i]) / focal, h[6 + i]];
  let g1 = col(0), g2 = col(1), g3 = col(2);
  if (g3[2] < 0) { g1 = neg(g1); g2 = neg(g2); g3 = neg(g3); }
  const width = Math.hypot(...g1), height = Math.hypot(...g2);
  if (!(width > 1e-9 && height > 1e-9)) return null;

  const rawAspect = height / width;
  const aspectForPnP = lockedAspect ?? rawAspect;

  /* symmetric orthonormalization splits any non-orthogonality evenly between right & up */
  const u = scale(g1, 1 / width);
  const v = scale(g2, 1 / height);
  let normal = normalise(cross(u, v));
  const mid = normalise(add(u, v));
  const diff = normalise(sub(u, v));
  let right = normalise(add(mid, diff));
  let up = normalise(cross(normal, right));
  normal = normalise(cross(right, up));

  /* geometric mean scale for initial translation */
  const geoScale = Math.sqrt(width * (height / Math.max(0.2, aspectForPnP)));
  let t = scale(g3, 1 / geoScale);
  if (t[2] < 0.15) return null;

  /* 6-DoF Levenberg-Marquardt PnP refinement against the 4 detected corners */
  const halfH = aspectForPnP * 0.5;
  const modelPts: [number, number][] = [
    [-0.5, halfH],
    [0.5, halfH],
    [0.5, -halfH],
    [-0.5, -halfH],
  ];

  const evalError = (rX: V3, rY: V3, pos: V3): number => {
    let err2 = 0;
    for (let i = 0; i < 4; i++) {
      const [X, Y] = modelPts[i];
      const cx = pos[0] + rX[0] * X + rY[0] * Y;
      const cy = pos[1] + rX[1] * X + rY[1] * Y;
      const cz = pos[2] + rX[2] * X + rY[2] * Y;
      if (cz <= 0.08) return Infinity;
      const dx = (focal * cx) / cz + px - corners[i].x;
      const dy = (focal * cy) / cz + py - corners[i].y;
      err2 += dx * dx + dy * dy;
    }
    return err2;
  };

  let curErr2 = evalError(right, up, t);
  let lambda = 1e-3;
  const jtj = new Float64Array(36);
  const jtr = new Float64Array(6);

  for (let iter = 0; iter < 6; iter++) {
    jtj.fill(0);
    jtr.fill(0);
    for (let i = 0; i < 4; i++) {
      const [X, Y] = modelPts[i];
      const qx = right[0] * X + up[0] * Y;
      const qy = right[1] * X + up[1] * Y;
      const qz = right[2] * X + up[2] * Y;
      const cx = qx + t[0], cy = qy + t[1], cz = qz + t[2];
      if (cz <= 0.08) break;
      const invZ = 1 / cz;
      const invZ2 = invZ * invZ;
      const rx = focal * cx * invZ + px - corners[i].x;
      const ry = focal * cy * invZ + py - corners[i].y;

      /* Jacobian rows for x and y reprojection wrt [dwx, dwy, dwz, dtx, dty, dtz] */
      const fx = focal * invZ;
      const fxz = -focal * cx * invZ2;
      const fyz = -focal * cy * invZ2;

      const jx0 = fxz * qy;
      const jx1 = fx * qz - fxz * qx;
      const jx2 = -fx * qy;
      const jx3 = fx;
      const jx4 = 0;
      const jx5 = fxz;

      const jy0 = -fx * qz + fyz * qy;
      const jy1 = -fyz * qx;
      const jy2 = fx * qx;
      const jy3 = 0;
      const jy4 = fx;
      const jy5 = fyz;

      const rowX = [jx0, jx1, jx2, jx3, jx4, jx5];
      const rowY = [jy0, jy1, jy2, jy3, jy4, jy5];
      for (let a = 0; a < 6; a++) {
        jtr[a] += rowX[a] * rx + rowY[a] * ry;
        for (let b = a; b < 6; b++) {
          jtj[a * 6 + b] += rowX[a] * rowX[b] + rowY[a] * rowY[b];
        }
      }
    }
    for (let a = 0; a < 6; a++) {
      jtj[a * 6 + a] += lambda * (1 + jtj[a * 6 + a]);
      for (let b = 0; b < a; b++) jtj[a * 6 + b] = jtj[b * 6 + a];
    }

    const step = solveLinear6(jtj, jtr);
    if (!step) break;
    const dw: V3 = [-step[0], -step[1], -step[2]];
    const nextRight = rotateRodrigues(right, dw);
    const nextUp = rotateRodrigues(up, dw);
    const nextT: V3 = [t[0] - step[3], t[1] - step[4], t[2] - step[5]];
    const nextErr2 = evalError(nextRight, nextUp, nextT);

    if (nextErr2 < curErr2) {
      right = nextRight;
      up = nextUp;
      t = nextT;
      const improvement = curErr2 - nextErr2;
      curErr2 = nextErr2;
      lambda = Math.max(1e-6, lambda * 0.35);
      if (improvement < 1e-4) break;
    } else {
      lambda *= 8;
    }
  }

  /* final orthonormal cleanup */
  right = normalise(right);
  normal = normalise(cross(right, up));
  up = normalise(cross(normal, right));

  return {
    position: t,
    right,
    up,
    normal,
    aspect: rawAspect,
    reprojError: Math.sqrt(curErr2 / 4),
  };
}

function solveLinear6(A: Float64Array, b: Float64Array): Float64Array | null {
  const m = new Float64Array(42);
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 6; c++) m[r * 7 + c] = A[r * 6 + c];
    m[r * 7 + 6] = b[r];
  }
  for (let col = 0; col < 6; col++) {
    let pivot = col;
    for (let r = col + 1; r < 6; r++) {
      if (Math.abs(m[r * 7 + col]) > Math.abs(m[pivot * 7 + col])) pivot = r;
    }
    if (Math.abs(m[pivot * 7 + col]) < 1e-12) return null;
    if (pivot !== col) {
      for (let j = col; j < 7; j++) {
        const tmp = m[col * 7 + j];
        m[col * 7 + j] = m[pivot * 7 + j];
        m[pivot * 7 + j] = tmp;
      }
    }
    const diag = m[col * 7 + col];
    for (let r = 0; r < 6; r++) {
      if (r === col) continue;
      const k = m[r * 7 + col] / diag;
      for (let j = col; j < 7; j++) m[r * 7 + j] -= k * m[col * 7 + j];
    }
  }
  const out = new Float64Array(6);
  for (let i = 0; i < 6; i++) out[i] = m[i * 7 + 6] / m[i * 7 + i];
  return out;
}

function rotateRodrigues(v: V3, w: V3): V3 {
  const theta = Math.hypot(w[0], w[1], w[2]);
  if (theta < 1e-10) return v;
  const kx = w[0] / theta, ky = w[1] / theta, kz = w[2] / theta;
  const c = Math.cos(theta), s = Math.sin(theta), omc = 1 - c;
  const kdv = kx * v[0] + ky * v[1] + kz * v[2];
  const cx = ky * v[2] - kz * v[1];
  const cy = kz * v[0] - kx * v[2];
  const cz = kx * v[1] - ky * v[0];
  return [
    v[0] * c + cx * s + kx * kdv * omc,
    v[1] * c + cy * s + ky * kdv * omc,
    v[2] * c + cz * s + kz * kdv * omc,
  ];
}

type V3 = [number, number, number];
const neg = (a: V3): V3 => [-a[0], -a[1], -a[2]];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const scale = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const normalise = (a: V3): V3 => scale(a, 1 / (Math.hypot(...a) || 1));
