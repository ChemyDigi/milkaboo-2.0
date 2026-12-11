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
   * report the real lens, and modern phone main cameras sit right around 65–68°. Combined with
   * PnP corner refinement, the scene locks tightly onto all four corners of the card.
   */
  cameraFov: 66,

  /** Long side of the downscaled frame the card is searched in, in pixels. */
  searchSize: 480,

  /**
   * The 3D models, slimmed down for phones from the Sketchfab originals credited below. Each file
   * holds several named pieces; lib/christmas-ar/scene.ts says which piece stands where.
   */
  models: ["/christmas/models/christmas-pack.glb", "/christmas/models/boba-cups.glb"],

  /**
   * Santa and the elf again, each with a small skeleton and a looping "Wave" clip. Same mesh, size
   * and footing as the still pieces in the pack, so they stand exactly where those did. Any GLB with
   * one skinned mesh and one animation clip can replace either file.
   */
  animated: {
    santa: "/christmas/models/santa-waving.glb",
    elf: "/christmas/models/elf-waving.glb",
  },

  /** Shown on the opening screen. The models are free to use commercially on condition their makers are credited. */
  credits: [
    { title: "Stylized Christmas Pack", author: "willowboxart", url: "https://sketchfab.com/3d-models/ea57b1cc9a1644229d2b1aef1901ca3a" },
    { title: "Boba Milk Tea Set", author: "qanitaarif0207", url: "https://sketchfab.com/3d-models/8af92804de1a4cf0bbad13d9d7a83cc9" },
  ],

  /** One-Euro filter tuning: steady when still, snappy when moving. */
  filter: {
    posMinCutoff: 2.2,
    posBeta: 4.5,
    rotMinCutoff: 1.8,
    rotBeta: 3.8,
  },

  /** How long the scene holds its place after the card is lost before it folds away, in seconds. */
  holdAfterLoss: 0.55,
} as const;
