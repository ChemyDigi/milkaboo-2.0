/** Everything worth tuning for the Christmas card AR experience, in one place. */
export const AR = {
  /**
   * What the camera looks for. For the test this is a plain dot on blank paper; for the printed
   * cards it becomes the Milka Boo logo. Only the words shown to the visitor come from here.
   */
  markerName: "the dot",

  /**
   * How far the scene spreads, measured in marker radii. With a 2 cm dot (radius 1 cm) and the
   * value 6, the snowy clearing is 12 cm across. Raise it for a bigger scene, lower it for a tighter one.
   */
  sceneRadius: 6,

  /**
   * Field of view assumed along the long side of the camera picture, in degrees. Browsers do not
   * report the real lens, and phone main cameras all sit close to this. A wrong guess only
   * stretches the scene's depth slightly: it still stays pinned to the marker.
   */
  cameraFov: 62,

  /** Long side of the downscaled frame the dot is searched in, in pixels. */
  searchSize: 400,
  /** Size of the full-resolution crop the dot is then measured in, in pixels. */
  measureSize: 128,

  /** How quickly the scene follows the marker, in seconds. Lower is snappier, higher is calmer. */
  followPosition: 0.06,
  followRotation: 0.14,
  /** How long the scene holds its place after the marker is lost before it folds away, in seconds. */
  holdAfterLoss: 0.4,

  models: {
    tree: "/christmas/models/pine-tree.glb",
    sleigh: "/christmas/models/santa-sleigh.glb",
    gift: "/christmas/models/gift.glb",
  },
} as const;
