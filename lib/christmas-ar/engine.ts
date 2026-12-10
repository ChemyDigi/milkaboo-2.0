import * as THREE from "three";
import { AR } from "./config";
import { CardTracker } from "./cardTracker";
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
 * Runs the experience: follows the printed card in the camera picture and draws the scene on it.
 * Create it once the camera is playing; call dispose() when leaving.
 */
export class ArEngine {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly stage = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(45, 1, 10, 100000);
  /** the card: origin at its centre, x right, y towards its top edge, z out of it, 1 unit = the card's width */
  private readonly anchor = new THREE.Group();

  private tracker: CardTracker | null = null;
  private restarting = false;

  private readonly targetPosition = new THREE.Vector3();
  private readonly targetRotation = new THREE.Quaternion();
  private readonly targetScale = new THREE.Vector3(1, 1, 1);
  private lastSeen = -Infinity;
  private placed = false;
  private presence = 0;
  private state: TrackingState = "searching";

  private raf = 0;
  private clock = 0;
  private lastTick = 0;
  private fps = 0;
  private poses = 0;
  private poseRate = 0;
  private rateClock = 0;
  private disposed = false;

  private constructor(private readonly options: ArEngineOptions, private readonly content: ChristmasScene) {
    this.renderer = new THREE.WebGLRenderer({ canvas: options.canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
    this.renderer.setClearColor(0x000000, 0);
    this.anchor.add(content.root);
    this.anchor.visible = false;
    this.stage.add(this.anchor);
  }

  static async create(options: ArEngineOptions): Promise<ArEngine> {
    const content = await createChristmasScene();
    const engine = new ArEngine(options, content);
    try {
      engine.tracker = await CardTracker.create(options.video, engine.onPose);
    } catch (error) {
      engine.dispose();
      throw error;
    }
    engine.lastTick = performance.now();
    engine.raf = requestAnimationFrame(engine.tick);
    return engine;
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.tracker?.dispose();
    this.tracker = null;
    this.content.dispose();
    this.renderer.dispose();
  }

  /** A fresh measurement of the card from the tracker (or null: the card is gone). */
  private onPose = (matrix: number[] | null) => {
    const tracker = this.tracker;
    if (!matrix || !tracker || this.disposed) return;
    this.poses++;
    this.lastSeen = performance.now();
    /* the tracker's origin is the artwork's corner and its unit is one artwork pixel:
       move to the card's centre and make the card's width the unit */
    pose.fromArray(matrix);
    recentre.makeTranslation(tracker.cardWidth / 2, tracker.cardHeight / 2, 0);
    pose.multiply(recentre).multiply(resize.makeScale(tracker.cardWidth, tracker.cardWidth, tracker.cardWidth));
    pose.decompose(this.targetPosition, this.targetRotation, this.targetScale);
    if (!this.placed) {
      /* first sight: appear in place rather than sliding in from wherever it was last */
      this.anchor.position.copy(this.targetPosition);
      this.anchor.quaternion.copy(this.targetRotation);
      this.placed = true;
    }
    this.anchor.scale.copy(this.targetScale);
  };

  private tick = (now: number) => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.tick);
    const dt = Math.min(0.1, (now - this.lastTick) / 1000);
    this.lastTick = now;
    this.clock += dt;
    if (dt > 0) this.fps += (1 / dt - this.fps) * 0.05;
    this.rateClock += dt;
    if (this.rateClock >= 1) {
      this.poseRate = this.poses / this.rateClock;
      this.poses = 0;
      this.rateClock = 0;
    }

    const { video } = this.options;
    const ready = video.readyState >= 2 && video.videoWidth > 0;
    if (ready) {
      this.followVideoSize();
      this.fitToVideo();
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

    this.content.update(this.clock, dt, this.presence);
    this.renderer.render(this.stage, this.camera);
    if (this.options.debug) this.drawDebug(this.options.debug, seen);
  };

  /** Turning the phone swaps the picture's width and height: the tracker is built for one size, so rebuild it. */
  private followVideoSize() {
    const { video } = this.options;
    const tracker = this.tracker;
    if (!tracker || this.restarting) return;
    if (tracker.inputWidth === video.videoWidth && tracker.inputHeight === video.videoHeight) return;
    this.restarting = true;
    tracker.dispose();
    this.tracker = null;
    CardTracker.create(video, this.onPose)
      .then((next) => {
        if (this.disposed) next.dispose();
        else this.tracker = next;
      })
      .catch(() => {
        /* leave the scene hidden; the next size change tries again */
      })
      .finally(() => {
        this.restarting = false;
      });
  }

  /** Scale that makes the camera picture cover the canvas, as CSS object-fit: cover does. */
  private coverScale(): number {
    const { video, canvas } = this.options;
    return Math.max(canvas.clientWidth / video.videoWidth, canvas.clientHeight / video.videoHeight);
  }

  /** Keeps the drawing surface and the virtual lens matched to the picture underneath. */
  private fitToVideo() {
    const { canvas } = this.options;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (w === 0 || h === 0 || !this.tracker) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
      this.renderer.setPixelRatio(ratio);
      this.renderer.setSize(w, h, false);
    }
    /* the picture is centred and scaled to cover, so the lens is centred with its focal length scaled to match */
    const fov = THREE.MathUtils.radToDeg(2 * Math.atan(h / 2 / (this.tracker.focal * this.coverScale())));
    if (Math.abs(fov - this.camera.fov) > 1e-4 || Math.abs(w / h - this.camera.aspect) > 1e-6) {
      this.camera.fov = fov;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }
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
    if (seen && this.placed) {
      this.anchor.updateMatrixWorld();
      ctx.beginPath();
      const half = AR.card.aspect / 2;
      for (const [x, y] of [[-0.5, -half], [0.5, -half], [0.5, half], [-0.5, half]]) {
        corner.set(x, y, 0).applyMatrix4(this.anchor.matrixWorld).project(this.camera);
        ctx.lineTo((corner.x * 0.5 + 0.5) * w, (0.5 - corner.y * 0.5) * h);
      }
      ctx.closePath();
      ctx.strokeStyle = "#39ff88";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    const lines = [
      seen ? "TRACKING" : "searching",
      `camera ${video.videoWidth}×${video.videoHeight}`,
      `${Math.round(this.fps)} fps, tracker ${this.poseRate.toFixed(0)}/s`,
    ];
    ctx.font = "12px ui-monospace, monospace";
    ctx.textAlign = "right";
    lines.forEach((line, i) => {
      ctx.fillStyle = "rgb(0 0 0 / 0.55)";
      ctx.fillRect(w - 12 - ctx.measureText(line).width - 6, 14 + i * 18, ctx.measureText(line).width + 12, 18);
      ctx.fillStyle = "#39ff88";
      ctx.fillText(line, w - 12, 27 + i * 18);
    });
  }
}

/* scratch objects, reused every frame */
const pose = new THREE.Matrix4();
const recentre = new THREE.Matrix4();
const resize = new THREE.Matrix4();
const corner = new THREE.Vector3();
