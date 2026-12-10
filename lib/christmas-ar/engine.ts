import * as THREE from "three";
import { AR } from "./config";
import { CardDetector, type CardCorners } from "./cardTracker";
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
 * Runs the experience: reads camera frames, finds the card's edges, and draws the scene around it.
 * Create it once the camera is playing; call dispose() when leaving.
 */
export class ArEngine {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly stage = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(50, 1, 0.02, 100);
  /** the card: origin at its centre, x to its right, y towards its top edge, z out of its face, 1 unit = its width */
  private readonly anchor = new THREE.Group();

  private readonly detector = new CardDetector();
  private readonly searchCanvas = document.createElement("canvas");
  private readonly searchCtx: CanvasRenderingContext2D;

  private readonly targetPosition = new THREE.Vector3();
  private readonly targetRotation = new THREE.Quaternion();
  /** the card's height / width, settled from many frames */
  private aspect = 0.7;
  private lastCorners: CardCorners | null = null;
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

    /* look for the card only when the camera has delivered a new picture */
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
      ? Math.min(1, this.presence + dt / this.content.revealSeconds)
      : Math.max(0, this.presence - dt / 0.35);
    if (this.presence === 0) this.placed = false;
    this.anchor.visible = this.presence > 0;

    const state: TrackingState = seen ? "tracking" : "searching";
    if (state !== this.state) {
      this.state = state;
      this.options.onTracking(state);
    }

    this.content.update(this.clock, dt, this.presence, this.aspect);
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

  /** Size of the small copy of the picture the card is searched in, and its scale against the full picture. */
  private searchSize(): { w: number; h: number; k: number } {
    const { video } = this.options;
    const k = AR.searchSize / Math.max(video.videoWidth, video.videoHeight);
    return { w: Math.round(video.videoWidth * k), h: Math.round(video.videoHeight * k), k };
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

  /** One pass of the tracker over the current camera picture. */
  private track(now: number) {
    const { video } = this.options;
    const { w, h, k } = this.searchSize();
    if (this.searchCanvas.width !== w || this.searchCanvas.height !== h) {
      this.searchCanvas.width = w;
      this.searchCanvas.height = h;
    }
    this.searchCtx.drawImage(video, 0, 0, w, h);
    const recent = now - this.lastSeen < 600 ? this.lastCorners : null;
    const found = this.detector.detect(this.searchCtx.getImageData(0, 0, w, h).data, w, h, this.focal() * k, recent);
    if (!found) return;
    const { pose } = found;
    this.lastCorners = found.corners;
    this.lastSeen = now;

    /* camera space in the tracker is x right, y down, z forward; three.js looks down -z with y up */
    this.targetPosition.set(pose.position[0], -pose.position[1], -pose.position[2]);
    this.targetRotation.setFromRotationMatrix(
      basis.makeBasis(
        axisX.set(pose.right[0], -pose.right[1], -pose.right[2]),
        axisY.set(pose.up[0], -pose.up[1], -pose.up[2]),
        axisZ.set(pose.normal[0], -pose.normal[1], -pose.normal[2]),
      ),
    );
    if (!this.placed) {
      /* first sight: appear in place rather than sliding in from wherever it was last */
      this.anchor.position.copy(this.targetPosition);
      this.anchor.quaternion.copy(this.targetRotation);
      this.aspect = pose.aspect;
      this.placed = true;
    }
    /* the card's proportions do not change, so let them settle slowly instead of breathing with every frame */
    this.aspect += (pose.aspect - this.aspect) * 0.08;
  }

  /** Outlines the card as the tracker sees it, with a few numbers. Shown with ?debug in the address. */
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
    const corners = this.lastCorners;
    if (corners && seen) {
      const s = this.coverScale(), { k } = this.searchSize();
      ctx.beginPath();
      corners.forEach((c, i) => {
        const x = ((c.x + 0.5) / k - video.videoWidth / 2) * s + w / 2, y = ((c.y + 0.5) / k - video.videoHeight / 2) * s + h / 2;
        ctx.lineTo(x, y);
        ctx.fillStyle = "#39ff88";
        ctx.fillText(["TL", "TR", "BR", "BL"][i], x + 6, y - 6);
      });
      ctx.closePath();
      ctx.strokeStyle = "#39ff88";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    const lines = [
      seen ? "TRACKING" : "searching",
      `camera ${video.videoWidth}×${video.videoHeight}`,
      `${Math.round(this.fps)} fps, tracker ${this.trackMs.toFixed(1)} ms`,
      seen ? `card ${(1 / this.aspect).toFixed(2)} : 1, ${this.targetPosition.length().toFixed(1)} widths away` : "",
    ];
    ctx.font = "12px ui-monospace, monospace";
    ctx.textAlign = "right";
    lines.forEach((line, i) => {
      if (!line) return;
      ctx.fillStyle = "rgb(0 0 0 / 0.55)";
      ctx.fillRect(w - 12 - ctx.measureText(line).width - 6, 14 + i * 18, ctx.measureText(line).width + 12, 18);
      ctx.fillStyle = "#39ff88";
      ctx.fillText(line, w - 12, 27 + i * 18);
    });
    ctx.textAlign = "left";
  }
}

/* scratch objects, reused every frame */
const basis = new THREE.Matrix4();
const axisX = new THREE.Vector3();
const axisY = new THREE.Vector3();
const axisZ = new THREE.Vector3();
