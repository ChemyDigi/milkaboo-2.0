import * as THREE from "three";
import { AR } from "./config";
import { DotDetector, pickPose, planRefineCrop, refineEllipse, solveCirclePose, type CirclePose, type Ellipse } from "./dotTracker";
import { createChristmasScene, type ChristmasScene } from "./scene";

export type TrackingState = "searching" | "tracking";

export type ArEngineOptions = {
  /** already playing the camera stream */
  video: HTMLVideoElement;
  /** transparent canvas laid exactly over the video */
  canvas: HTMLCanvasElement;
  onTracking: (state: TrackingState) => void;
  /** optional canvas, same box as the video, to outline what the tracker sees */
  debug?: HTMLCanvasElement | null;
};

/**
 * Runs the experience: reads camera frames, finds the marker, and draws the scene standing on it.
 * Create it once the camera is playing; call dispose() when leaving.
 */
export class ArEngine {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly stage = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(50, 1, 0.5, 5000);
  /** the card: its origin is the marker's centre, its Y axis is the card's normal, 1 unit = marker radius */
  private readonly anchor = new THREE.Group();

  private readonly detector = new DotDetector();
  private readonly searchCanvas = document.createElement("canvas");
  private readonly measureCanvas = document.createElement("canvas");
  private readonly searchCtx: CanvasRenderingContext2D;
  private readonly measureCtx: CanvasRenderingContext2D;

  private readonly targetPosition = new THREE.Vector3();
  private readonly targetRotation = new THREE.Quaternion();
  private lastPose: CirclePose | null = null;
  private lastEllipse: Ellipse | null = null;
  private lastSeen = -Infinity;
  private placed = false;
  private presence = 0;
  private state: TrackingState = "searching";

  private raf = 0;
  private clock = 0;
  private lastTick = 0;
  private lastVideoTime = -1;
  private fps = 0;
  private trackMs = 0;
  private disposed = false;

  private constructor(private readonly options: ArEngineOptions, private readonly content: ChristmasScene) {
    this.renderer = new THREE.WebGLRenderer({ canvas: options.canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
    this.renderer.setClearColor(0x000000, 0);
    this.searchCtx = this.searchCanvas.getContext("2d", { willReadFrequently: true })!;
    this.measureCtx = this.measureCanvas.getContext("2d", { willReadFrequently: true })!;

    content.root.scale.setScalar(AR.sceneRadius);
    this.anchor.add(content.root);
    this.anchor.visible = false;
    this.stage.add(this.anchor);
  }

  static async create(options: ArEngineOptions): Promise<ArEngine> {
    const content = await createChristmasScene();
    const engine = new ArEngine(options, content);
    engine.lastTick = performance.now();
    engine.raf = requestAnimationFrame(engine.tick);
    return engine;
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.content.dispose();
    this.renderer.dispose();
  }

  private tick = (now: number) => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.tick);
    const dt = Math.min(0.1, (now - this.lastTick) / 1000);
    this.lastTick = now;
    this.clock += dt;
    if (dt > 0) this.fps += (1 / dt - this.fps) * 0.05;

    const { video } = this.options;
    const ready = video.readyState >= 2 && video.videoWidth > 0;
    if (ready) this.fitToVideo();

    /* look for the marker only when the camera has delivered a new picture */
    if (ready && video.currentTime !== this.lastVideoTime) {
      this.lastVideoTime = video.currentTime;
      const t0 = performance.now();
      this.track(now);
      this.trackMs += (performance.now() - t0 - this.trackMs) * 0.1;
    }

    const seen = now - this.lastSeen < AR.holdAfterLoss * 1000;
    if (seen && this.placed) {
      /* ease towards the newest measurement: frame-rate independent, and it hides sensor jitter */
      this.anchor.position.lerp(this.targetPosition, 1 - Math.exp(-dt / AR.followPosition));
      this.anchor.quaternion.slerp(this.targetRotation, 1 - Math.exp(-dt / AR.followRotation));
    }
    this.presence = seen
      ? Math.min(1, this.presence + dt / 1.1)
      : Math.max(0, this.presence - dt / 0.3);
    if (this.presence === 0) this.placed = false;
    this.anchor.visible = this.presence > 0;

    const state: TrackingState = seen ? "tracking" : "searching";
    if (state !== this.state) {
      this.state = state;
      this.options.onTracking(state);
    }

    this.content.update(this.clock, dt, this.presence);
    this.renderer.render(this.stage, this.camera);
    if (this.options.debug) this.drawDebug(this.options.debug, seen);
  };

  /** Scale that makes the camera picture cover the canvas, as CSS object-fit: cover does. */
  private coverScale(): number {
    const { video, canvas } = this.options;
    return Math.max(canvas.clientWidth / video.videoWidth, canvas.clientHeight / video.videoHeight);
  }

  /** Focal length in camera-picture pixels, from the assumed field of view. */
  private focal(): number {
    const { video } = this.options;
    return Math.max(video.videoWidth, video.videoHeight) / 2 / Math.tan(THREE.MathUtils.degToRad(AR.cameraFov / 2));
  }

  /** Keeps the drawing surface and the virtual lens matched to the picture underneath. */
  private fitToVideo() {
    const { canvas } = this.options;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (w === 0 || h === 0) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
      this.renderer.setPixelRatio(ratio);
      this.renderer.setSize(w, h, false);
    }
    /* the picture is centred and scaled to cover, so the lens is centred with its focal length scaled to match */
    const fov = THREE.MathUtils.radToDeg(2 * Math.atan(h / 2 / (this.focal() * this.coverScale())));
    if (Math.abs(fov - this.camera.fov) > 1e-4 || Math.abs(w / h - this.camera.aspect) > 1e-6) {
      this.camera.fov = fov;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }
  }

  /** One pass of the tracker over the current camera picture. Positions are in picture pixels, origin top-left. */
  private track(now: number) {
    const { video } = this.options;
    const vw = video.videoWidth, vh = video.videoHeight;

    /* 1. find the dot in a small copy of the picture */
    const k = AR.searchSize / Math.max(vw, vh);
    const sw = Math.round(vw * k), sh = Math.round(vh * k);
    if (this.searchCanvas.width !== sw || this.searchCanvas.height !== sh) {
      this.searchCanvas.width = sw;
      this.searchCanvas.height = sh;
    }
    this.searchCtx.drawImage(video, 0, 0, sw, sh);
    const small = this.searchCtx.getImageData(0, 0, sw, sh);
    const near = this.lastEllipse && now - this.lastSeen < 500
      ? { cx: this.lastEllipse.cx * k - 0.5, cy: this.lastEllipse.cy * k - 0.5 }
      : null;
    const found = this.detector.detect(small.data, sw, sh, near);
    if (!found) return;
    const rough: Ellipse = { cx: (found.cx + 0.5) / k, cy: (found.cy + 0.5) / k, a: found.a / k, b: found.b / k, angle: found.angle };

    /* 2. measure it properly in a full-resolution crop */
    const crop = planRefineCrop(rough, vw, vh, AR.measureSize);
    if (this.measureCanvas.width !== crop.dw || this.measureCanvas.height !== crop.dh) {
      this.measureCanvas.width = crop.dw;
      this.measureCanvas.height = crop.dh;
    }
    this.measureCtx.drawImage(video, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, crop.dw, crop.dh);
    const guess: Ellipse = {
      cx: (rough.cx - crop.sx) * crop.scale - 0.5,
      cy: (rough.cy - crop.sy) * crop.scale - 0.5,
      a: rough.a * crop.scale,
      b: rough.b * crop.scale,
      angle: rough.angle,
    };
    const fine = refineEllipse(this.measureCtx.getImageData(0, 0, crop.dw, crop.dh).data, crop.dw, crop.dh, guess);
    if (!fine) return;
    const ellipse: Ellipse = {
      cx: (fine.cx + 0.5) / crop.scale + crop.sx,
      cy: (fine.cy + 0.5) / crop.scale + crop.sy,
      a: fine.a / crop.scale,
      b: fine.b / crop.scale,
      angle: fine.angle,
    };

    /* 3. turn the outline into a place in space */
    const pair = solveCirclePose(ellipse, this.focal(), vw / 2, vh / 2);
    if (!pair) return;
    const pose = pickPose(pair, now - this.lastSeen < 500 ? this.lastPose : null);
    this.lastPose = pose;
    this.lastEllipse = ellipse;
    this.lastSeen = now;

    /* camera space here is x right, y down, z forward; three.js looks down -z with y up */
    this.targetPosition.set(pose.center[0], -pose.center[1], -pose.center[2]);
    up.set(pose.normal[0], -pose.normal[1], -pose.normal[2]).normalize();
    /* A dot cannot tell us which way the card is turned, so face the scene towards the visitor:
       its front is "down the screen", laid flat on the card. The logo will supply the real answer. */
    front.set(0, -1, 0).addScaledVector(up, up.y);
    if (front.lengthSq() < 1e-6) front.set(0, 0, 1).addScaledVector(up, -up.z);
    front.normalize();
    side.crossVectors(up, front);
    this.targetRotation.setFromRotationMatrix(basis.makeBasis(side, up, front));

    if (!this.placed) {
      /* first sight: appear in place rather than sliding in from wherever it was last */
      this.anchor.position.copy(this.targetPosition);
      this.anchor.quaternion.copy(this.targetRotation);
      this.placed = true;
    }
  }

  private drawDebug(canvas: HTMLCanvasElement, seen: boolean) {
    const { video } = this.options;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
    }
    const ctx = canvas.getContext("2d")!;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const e = this.lastEllipse;
    if (e && seen) {
      const s = this.coverScale();
      ctx.beginPath();
      ctx.ellipse((e.cx - video.videoWidth / 2) * s + w / 2, (e.cy - video.videoHeight / 2) * s + h / 2, e.a * s, e.b * s, e.angle, 0, Math.PI * 2);
      ctx.strokeStyle = "#39ff88";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    const pose = seen ? this.lastPose : null;
    const lines = [
      seen ? "TRACKING" : "searching",
      `camera ${video.videoWidth}×${video.videoHeight}`,
      `${Math.round(this.fps)} fps, tracker ${this.trackMs.toFixed(1)} ms`,
      pose ? `tilt ${Math.round(THREE.MathUtils.radToDeg(Math.acos(Math.min(1, -pose.normal[2]))))}°, ${pose.center[2].toFixed(1)} radii away` : "",
    ];
    ctx.font = "12px ui-monospace, monospace";
    ctx.textAlign = "right";
    lines.forEach((line, i) => {
      ctx.fillStyle = "rgb(0 0 0 / 0.55)";
      ctx.fillRect(w - 12 - ctx.measureText(line).width - 6, 14 + i * 18, ctx.measureText(line).width + 12, line ? 18 : 0);
      ctx.fillStyle = "#39ff88";
      ctx.fillText(line, w - 12, 27 + i * 18);
    });
  }
}

/* scratch objects, reused every frame */
const up = new THREE.Vector3();
const front = new THREE.Vector3();
const side = new THREE.Vector3();
const basis = new THREE.Matrix4();
