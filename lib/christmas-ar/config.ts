/** Everything worth tuning for the Christmas card AR experience, in one place. */
export const AR = {
  /** What the visitor is asked to point the camera at. */
  markerName: "your Christmas card",

  card: {
    /**
     * height / width of the card the scene's layout was drawn for. The real card's proportions are
     * measured by the tracker, and the layout is stretched to fit, so this never needs to match the print.
     */
    aspect: 0.75,
  },

  /**
   * Field of view assumed along the long side of the camera picture, in degrees. Browsers do not
   * report the real lens, and phone main cameras all sit close to this. A wrong guess only
   * stretches the scene's depth slightly: it still sits exactly on the card's four corners.
   */
  cameraFov: 62,

  /** Long side of the downscaled frame the card is searched in, in pixels. */
  searchSize: 420,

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
  holdAfterLoss: 0.35,
} as const;
