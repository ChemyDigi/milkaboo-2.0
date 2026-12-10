/** Everything worth tuning for the Christmas card AR experience, in one place. */
export const AR = {
  /** What the visitor is asked to point the camera at. */
  markerName: "your Christmas card",

  /**
   * The printed card, as the tracker knows it. `target` is compiled from the card artwork. If the
   * artwork ever changes, compile the new image at https://hiukim.github.io/mind-ar-js-doc/tools/compile
   * and replace the file, or the camera will stop recognising the card.
   */
  card: {
    target: "/christmas/postcard.mind",
    /** height / width of the artwork (1086 / 1448) */
    aspect: 0.75,
  },

  /** The image-tracking library (MindAR, MIT), served as static files and loaded only once the camera opens. */
  trackerScript: "/christmas/vendor/mindar/mindar-image.prod.js",

  /**
   * The 3D models, slimmed down for phones from the Sketchfab originals credited below. Each file
   * holds several named pieces; lib/christmas-ar/scene.ts says which piece stands where.
   */
  models: ["/christmas/models/christmas-pack.glb", "/christmas/models/boba-cups.glb"],

  /** Shown on the opening screen. The models are free to use commercially on condition their makers are credited. */
  credits: [
    { title: "Stylized Christmas Pack", author: "willowboxart", url: "https://sketchfab.com/3d-models/ea57b1cc9a1644229d2b1aef1901ca3a" },
    { title: "Boba Milk Tea Set", author: "qanitaarif0207", url: "https://sketchfab.com/3d-models/8af92804de1a4cf0bbad13d9d7a83cc9" },
  ],

  /** How quickly the scene follows the card, in seconds. Lower is snappier, higher is calmer. */
  followPosition: 0.05,
  followRotation: 0.09,
  /** How long the scene holds its place after the card is lost before it folds away, in seconds. */
  holdAfterLoss: 0.3,
} as const;
