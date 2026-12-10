import { AR } from "./config";

/**
 * Finds the printed Christmas card in the camera picture and reports where it is in space.
 *
 * The recognising is done by MindAR's image tracker (public/christmas/vendor/mindar, MIT licence):
 * it knows the card's artwork from a precompiled description (AR.card.target), looks for the same
 * pattern of details in each camera frame, and follows it from frame to frame. Because it matches
 * the whole picture rather than one mark, handwriting in the middle or a thumb over a corner does
 * not throw it off.
 *
 * This file only wraps it: loads the script on demand, feeds it the video, and hands back one
 * matrix per frame.
 */

type MindController = {
  inputWidth: number;
  inputHeight: number;
  addImageTargets(url: string): Promise<{ dimensions: [number, number][] }>;
  dummyRun(input: HTMLVideoElement): void;
  processVideo(input: HTMLVideoElement): void;
  stopProcessVideo(): void;
  dispose(): void;
};
type MindImage = {
  Controller: new (options: {
    inputWidth: number;
    inputHeight: number;
    maxTrack?: number;
    warmupTolerance?: number;
    missTolerance?: number;
    filterMinCF?: number;
    filterBeta?: number;
    onUpdate?: (data: { type: string; targetIndex?: number; worldMatrix?: number[] | null }) => void;
  }) => MindController;
};
declare global {
  interface Window {
    MINDAR?: { IMAGE?: MindImage };
  }
}

let loading: Promise<MindImage> | null = null;

/** Adds the tracker's script to the page once. It is about 2 MB, so it is not part of the site's own bundle. */
function loadMindAR(): Promise<MindImage> {
  loading ??= new Promise<MindImage>((resolve, reject) => {
    if (window.MINDAR?.IMAGE) return resolve(window.MINDAR.IMAGE);
    const script = document.createElement("script");
    script.type = "module";
    script.src = AR.trackerScript;
    script.onload = () => (window.MINDAR?.IMAGE ? resolve(window.MINDAR.IMAGE) : reject(new Error("Tracker script did not start")));
    script.onerror = () => reject(new Error("Tracker script failed to load"));
    document.head.append(script);
  }).catch((error) => {
    loading = null;
    throw error;
  });
  return loading;
}

export class CardTracker {
  /** size of the camera picture this tracker was set up for */
  readonly inputWidth: number;
  readonly inputHeight: number;
  /** size of the card in the tracker's own units (pixels of the compiled artwork) */
  cardWidth = 1;
  cardHeight = 1;

  private constructor(private readonly controller: MindController) {
    this.inputWidth = controller.inputWidth;
    this.inputHeight = controller.inputHeight;
  }

  /**
   * `onPose` receives a column-major 4x4 matrix (three.js layout) placing the card's artwork in
   * camera space: origin at the artwork's bottom-left corner, x right, y up the card, z out of
   * it, one unit per artwork pixel. It receives null when the card is lost.
   */
  static async create(video: HTMLVideoElement, onPose: (matrix: number[] | null) => void): Promise<CardTracker> {
    const { Controller } = await loadMindAR();
    /* the tracker reads the picture size from the element's attributes */
    video.width = video.videoWidth;
    video.height = video.videoHeight;
    const controller = new Controller({
      inputWidth: video.videoWidth,
      inputHeight: video.videoHeight,
      maxTrack: 1,
      /* a card must be seen for a few frames before it counts, and may vanish for a few before it is dropped */
      warmupTolerance: 3,
      missTolerance: 5,
      onUpdate: (data) => {
        if (data.type === "updateMatrix") onPose(data.worldMatrix ?? null);
      },
    });
    const tracker = new CardTracker(controller);
    const { dimensions } = await controller.addImageTargets(AR.card.target);
    [tracker.cardWidth, tracker.cardHeight] = dimensions[0];
    /* the first frame compiles the GPU programs, which is slow: do it before the visitor is aiming */
    controller.dummyRun(video);
    controller.processVideo(video);
    return tracker;
  }

  /** Focal length in camera-picture pixels: the tracker assumes a 45 degree view across the picture's height. */
  get focal(): number {
    return this.inputHeight / 2 / Math.tan(Math.PI / 8);
  }

  dispose() {
    this.controller.dispose();
  }
}
