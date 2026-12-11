import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { AR } from "./config";
import type { CardLightSample } from "./cardTracker";

/**
 * The 3D Milka Boo Christmas pop-up diorama resting on the flat bottom half of the folded card:
 * - Sculpted 3D snowdrift blanket inset cleanly inside the card's border margin
 * - Central glowing Christmas tree with star topper & gifts, flanked by snowy pines
 * - Milka Boo cow mascot, snowman, waving elf, gingerbread & Milka Boo boba cups on the left
 * - Santa waving from his sleigh with gift sack & two prancing reindeer on the right
 * - Warm glowing corner lanterns, snow-dusted wooden fence, lamp post & snow-capped pebbles
 * - Draped warm golden fairy-light garland spanning the top edge of the upright writing half
 * - Rich swirling 3D snowfall + festive sparkle reveal
 *
 * Laid out in "table" coordinates: card bottom half lies flat, x right (-0.5..0.5),
 * z towards reader (-HZ..HZ), y up off the card.
 */
export type ChristmasScene = {
  root: THREE.Group;
  /** how long the whole entrance takes; the engine runs `presence` from 0 to 1 over this */
  revealSeconds: number;
  /** `presence` runs 0..1: 0 folded away, 1 fully grown. `aspect` is the real card's height / width. */
  update(time: number, dt: number, presence: number, aspect: number, ambientLight?: CardLightSample): void;
  dispose(): void;
};

const HX = 0.5;
const HZ = AR.card.aspect / 2;

/* Inset footprint of the snow blanket so the printed red-and-green card border stays framed around it. */
const SNOW_HX = 0.435;
const SNOW_HZ = HZ * 0.84;

type Item = {
  piece: string;
  x: number;
  z: number;
  height: number;
  turn?: number;
  lean?: number;
  lift?: number;
  lively?: boolean;
  /** optional coloured light spill pooled onto the snow around this item */
  spillColor?: string;
  spillSize?: number;
  /** order weight 0..1 for the magical reveal pop-up */
  revealOrder?: number;
};

/*
 * Stage composition inspired by the Milka Boo folded pop-up card mockup:
 * - Center-back: grand glowing Christmas tree with star topper & wrapped presents
 * - Left hero: Milka Boo cow mascot, cheerful snowman, waving elf, boba cups & snowy pines
 * - Right hero: Santa waving in his sleigh with two reindeer & pine backdrop (assembled separately)
 * - Foreground corners: warm lanterns, mini wooden fence, lamp post & snow-capped pebbles
 */
const ITEMS: Item[] = [
  /* center hero tree & gifts */
  { piece: "tree", x: 0.0, z: -0.095, height: 0.345, turn: 0.25, spillColor: "#ffbe4d", spillSize: 0.30, revealOrder: 0.14 },
  { piece: "giftBox1", x: -0.056, z: -0.015, height: 0.050, turn: 0.35, spillColor: "#ff5a79", spillSize: 0.11, revealOrder: 0.36 },
  { piece: "giftBox2", x: 0.048, z: -0.012, height: 0.048, turn: -0.45, spillColor: "#ff4f6e", spillSize: 0.11, revealOrder: 0.40 },
  { piece: "giftBox4", x: -0.006, z: 0.008, height: 0.040, turn: 0.18, revealOrder: 0.44 },
  { piece: "giftBox3", x: 0.092, z: -0.052, height: 0.044, turn: 0.55, spillColor: "#4de8a4", spillSize: 0.10, revealOrder: 0.42 },
  { piece: "giftBag2", x: -0.096, z: -0.058, height: 0.056, turn: 0.40, revealOrder: 0.38 },

  /* back-left evergreen grove */
  { piece: "tree", x: -0.34, z: -0.175, height: 0.265, turn: 1.4, spillColor: "#ffd257", spillSize: 0.22, revealOrder: 0.22 },
  { piece: "tree", x: -0.39, z: -0.045, height: 0.185, turn: 3.1, revealOrder: 0.28 },
  { piece: "tree", x: -0.225, z: -0.20, height: 0.195, turn: 4.5, revealOrder: 0.24 },
  { piece: "tree", x: -0.125, z: -0.19, height: 0.155, turn: 0.9, revealOrder: 0.20 },

  /* left hero zone: Milka Boo cow mascot, snowman, waving elf & boba cups */
  { piece: "cow", x: -0.225, z: -0.035, height: 0.185, turn: 0.32, lively: true, spillColor: "#ff9ed6", spillSize: 0.24, revealOrder: 0.30 },
  { piece: "snowman", x: -0.125, z: 0.095, height: 0.148, turn: 0.26, lively: true, spillColor: "#9ee4ff", spillSize: 0.17, revealOrder: 0.48 },
  { piece: "elf", x: -0.315, z: 0.035, height: 0.122, turn: 0.56, spillColor: "#5ef0a8", spillSize: 0.15, revealOrder: 0.46 },
  { piece: "cup3", x: -0.215, z: 0.125, height: 0.084, turn: 0.22, lively: true, spillColor: "#ffb86b", spillSize: 0.13, revealOrder: 0.56 },
  { piece: "cup6", x: -0.17, z: 0.165, height: 0.074, turn: -0.24, lively: true, spillColor: "#ff7eb8", spillSize: 0.12, revealOrder: 0.62 },
  { piece: "gingerbread", x: -0.015, z: 0.135, height: 0.076, turn: 0.12, lively: true, spillColor: "#ffae44", spillSize: 0.12, revealOrder: 0.58 },
  { piece: "candyCane", x: -0.365, z: 0.095, height: 0.098, turn: 0.5, lean: 0.14, revealOrder: 0.54 },

  /* back-right evergreen grove framing Santa's sleigh */
  { piece: "tree", x: 0.34, z: -0.175, height: 0.255, turn: 2.3, spillColor: "#ff88bb", spillSize: 0.22, revealOrder: 0.24 },
  { piece: "tree", x: 0.395, z: -0.085, height: 0.195, turn: 4.8, revealOrder: 0.30 },
  { piece: "tree", x: 0.185, z: -0.205, height: 0.17, turn: 1.1, revealOrder: 0.22 },

  /* right foreground festive accents */
  { piece: "cup2", x: 0.215, z: 0.155, height: 0.082, turn: -0.35, lively: true, spillColor: "#d98cff", spillSize: 0.13, revealOrder: 0.64 },
  { piece: "giftBox5", x: 0.285, z: 0.145, height: 0.040, turn: -0.4, revealOrder: 0.68 },
  { piece: "candyCane", x: 0.355, z: 0.10, height: 0.095, turn: -0.6, lean: -0.14, revealOrder: 0.66 },
];

/* Trees that carry sparkling fairy-light ornaments & star halos */
const TREE_LIGHTS = [
  { x: 0.0, z: -0.095, h: 0.345, hero: true, order: 0.14 },
  { x: -0.34, z: -0.175, h: 0.265, hero: false, order: 0.22 },
  { x: 0.34, z: -0.175, h: 0.255, hero: false, order: 0.24 },
  { x: -0.39, z: -0.045, h: 0.185, hero: false, order: 0.28 },
  { x: 0.395, z: -0.085, h: 0.195, hero: false, order: 0.30 },
];

/* Santa's grounded sleigh & reindeer stage placement on the right snowdrift */
const SLEIGH_POS = { x: 0.265, z: 0.015, turn: -1.28, scale: 0.082 };

/* Entrance timings, in seconds */
const SNOW_BLOOM = 0.68;
const SPARK_TRAVEL = 1.65;
const POP = 0.48;
const SLEIGH_AT = 0.62;
const GARLAND_AT = 0.85;
const REVEAL = SPARK_TRAVEL + 0.72;

const SPARKS = 280;
const SNOW_COUNT = 280;

const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
const easeOutBack = (t: number) => {
  const c = 1.9;
  const u = t - 1;
  return 1 + (c + 1) * u * u * u + c * u * u;
};

/** Smooth rounded-rectangle mask (0 at outer snow rim, 1 inside the drift blanket). */
function snowEdgeFactor(x: number, z: number): number {
  const wave =
    Math.sin(x * 17 + z * 11) * 0.007 +
    Math.cos(x * 26 - z * 18) * 0.0035;
  const r = 0.042;
  const bx = SNOW_HX - r;
  const bz = SNOW_HZ - r;
  const qx = Math.abs(x) - bx;
  const qz = Math.abs(z) - bz;
  const d =
    Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) +
    Math.min(Math.max(qx, qz), 0) -
    r +
    wave;
  return smoothstep(0, 0.068, -d);
}

/** Deterministic sculpted snowdrift height at canonical card coordinates (x, z). */
function snowSurfaceY(x: number, z: number): number {
  const edge = snowEdgeFactor(x, z);
  if (edge <= 0) return 0;
  const backSlope = clamp01((-z / SNOW_HZ + 0.5) * 0.52) * 0.014;
  const drifts =
    0.0055 * Math.sin(x * 8.5 + 0.4) * Math.cos(z * 10.0 - 0.3) +
    0.0036 * Math.sin(x * 15.0 - z * 12.0 + 1.1) +
    0.0028 * Math.cos(x * 6.0 + z * 7.5);
  const centerMound = Math.exp(-((x * x) / 0.045 + ((z + 0.09) * (z + 0.09)) / 0.032)) * 0.011;
  const leftMound = Math.exp(-(((x + 0.24) * (x + 0.24)) / 0.038 + ((z + 0.05) * (z + 0.05)) / 0.03)) * 0.008;
  const rightMound = Math.exp(-(((x - 0.28) * (x - 0.28)) / 0.042 + ((z + 0.04) * (z + 0.04)) / 0.03)) * 0.007;
  return edge * Math.max(0.005, 0.016 + backSlope + drifts + centerMound + leftMound + rightMound);
}

/** Catenary Y height for the draped warm fairy-light string along the top of the upright writing half. */
function topGarlandY(x: number, fit: number): number {
  /* Symmetrical upright writing half is 2 * HZ * fit tall; hang gently along its upper rim. */
  const topY = Math.min(0.76, Math.max(0.48, 2 * HZ * fit * 0.96));
  const u = clamp01((x + 0.46) / 0.92);
  /* 3 graceful festoon swags matching the card mockup */
  const spans = 3;
  const local = (u * spans) % 1;
  const sag = Math.sin(local * Math.PI) * 0.042;
  return topY - sag;
}

export async function createChristmasScene(): Promise<ChristmasScene> {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [files, santaFile, elfFile] = await Promise.all([
    Promise.all(AR.models.map((url) => loader.loadAsync(url))),
    loader.loadAsync(AR.animated.santa),
    loader.loadAsync(AR.animated.elf),
  ]);
  const disposables: { dispose(): void }[] = [];

  /* boost colour saturation, contrast, and PBR sheen on every loaded GLB material */
  const upgradedMats = new Set<THREE.Material>();
  const pieces = new Map<string, { mesh: THREE.Mesh; height: number }>();

  for (let fileIdx = 0; fileIdx < files.length; fileIdx++) {
    const file = files[fileIdx];
    const isBoba = fileIdx === 1;
    const isCow = fileIdx === 2;
    file.scene.updateMatrixWorld(true);
    file.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const mat = o.material as THREE.MeshStandardMaterial;
      if (mat && !upgradedMats.has(mat)) {
        upgradedMats.add(mat);
        if (mat.map) {
          const sat = isCow ? 1.12 : isBoba ? 1.35 : 1.42;
          const contrast = isCow ? 1.03 : isBoba ? 1.08 : 1.10;
          const vibrantMap = saturateTexture(mat.map, sat, contrast);
          if (vibrantMap) {
            mat.map.dispose();
            mat.map = vibrantMap;
            disposables.push(vibrantMap);
          }
        }
        if (isCow) {
          /* preserve the cow's cute soft vinyl/plush shading and normal/roughness maps */
          mat.roughness = 0.62;
          mat.metalness = 0.02;
          mat.envMapIntensity = 0.9;
        } else {
          /* richer satin holiday paint & glossy boba cup finish */
          mat.roughness = isBoba ? 0.28 : 0.48;
          mat.metalness = isBoba ? 0.05 : 0.07;
          mat.envMapIntensity = isBoba ? 1.3 : 1.12;
        }
        mat.needsUpdate = true;
      }
      const box = new THREE.Box3().setFromObject(o);
      pieces.set(o.name, { mesh: o, height: Math.max(0.001, box.max.y - box.min.y) });
      disposables.push(o.geometry, o.material as THREE.Material);
    });
  }

  const piece = (name: string) => {
    const found = pieces.get(name);
    if (!found) throw new Error(`Christmas scene: no piece called "${name}" in the model files`);
    return found;
  };

  /* ---------- Santa and the elf, waving: their skeletons loop smoothly ---------- */
  const mixers: THREE.AnimationMixer[] = [];
  const actor = (file: { scene: THREE.Group; animations: THREE.AnimationClip[] }, startAt: number) => {
    const paint = piece("tree").mesh.material as THREE.Material;
    file.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const own = o.material as THREE.MeshStandardMaterial;
      own.map?.dispose();
      own.dispose();
      o.material = paint;
      o.castShadow = true;
      o.receiveShadow = true;
      o.frustumCulled = false;
      disposables.push(o.geometry);
    });
    const clip = file.animations[0];
    if (clip) {
      const mixer = new THREE.AnimationMixer(file.scene);
      const action = mixer.clipAction(clip);
      action.play();
      action.time = startAt * clip.duration;
      mixers.push(mixer);
    }
    return file.scene;
  };
  const actors: Record<string, THREE.Object3D> = {
    santa: actor(santaFile, 0),
    elf: actor(elfFile, 0.37),
  };

  const root = new THREE.Group();
  /* lay table coordinates onto the card: up off paper is card +z, reader's side is card -y */
  const table = new THREE.Group();
  table.rotation.x = Math.PI / 2;
  root.add(table);

  /* ---------- warm cozy festive lighting vs crisp winter snow ---------- */
  const hemi = new THREE.HemisphereLight("#eef6ff", "#889bd4", 1.18);
  table.add(hemi);

  const keyLight = new THREE.DirectionalLight("#fff1d4", 1.85);
  keyLight.position.set(-0.42, 1.35, 0.82);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 0.1;
  keyLight.shadow.camera.far = 3.2;
  keyLight.shadow.camera.left = -0.62;
  keyLight.shadow.camera.right = 0.62;
  keyLight.shadow.camera.top = 0.62;
  keyLight.shadow.camera.bottom = -0.62;
  keyLight.shadow.bias = -0.0006;
  keyLight.shadow.normalBias = 0.012;
  keyLight.shadow.radius = 3.0;
  table.add(keyLight);

  /* soft cool winter rim + warm rosy rim for rich depth */
  const pinkRim = new THREE.DirectionalLight("#ff98cc", 0.58);
  pinkRim.position.set(-0.9, 0.6, -0.75);
  table.add(pinkRim);

  const winterRim = new THREE.DirectionalLight("#8ad8ff", 0.68);
  winterRim.position.set(0.95, 0.72, -0.55);
  table.add(winterRim);

  /* warm practical point lights: central tree, corner lanterns & top draped fairy garland */
  const treeWarmLight = new THREE.PointLight("#ffc454", 1.05, 1.25, 1.6);
  treeWarmLight.position.set(0, 0.22, -0.05);
  table.add(treeWarmLight);

  const leftLanternLight = new THREE.PointLight("#ffae42", 0.85, 0.85, 1.7);
  leftLanternLight.position.set(-0.33, 0.095, 0.17);
  table.add(leftLanternLight);

  const rightLanternLight = new THREE.PointLight("#ffae42", 0.85, 0.85, 1.7);
  rightLanternLight.position.set(0.33, 0.095, 0.17);
  table.add(rightLanternLight);

  const topGarlandLight = new THREE.PointLight("#ffd27d", 0.72, 1.45, 1.5);
  topGarlandLight.position.set(0, 0.52, -0.26);
  table.add(topGarlandLight);

  /* ---------- emissive materials for bulbs & central tree star topper ---------- */
  const baseMat = piece("tree").mesh.material as THREE.MeshStandardMaterial;
  const bulbGlow = baseMat.clone();
  bulbGlow.emissive.set("#fff2cc");
  bulbGlow.emissiveMap = baseMat.map;
  bulbGlow.emissiveIntensity = 1.65;
  bulbGlow.roughness = 0.24;
  disposables.push(bulbGlow);

  const starGlow = baseMat.clone();
  starGlow.emissive.set("#ffd447");
  starGlow.emissiveMap = baseMat.map;
  starGlow.emissiveIntensity = 1.15;
  starGlow.roughness = 0.20;
  starGlow.metalness = 0.28;
  disposables.push(starGlow);

  /* ---------- seamless card grounding: shadow catcher + sculpted 3D snow blanket ---------- */
  const shadowCatcherGeo = new THREE.PlaneGeometry(0.98, 2 * HZ - 0.01);
  const shadowCatcherMat = new THREE.ShadowMaterial({ color: "#1f1838", opacity: 0.24, transparent: true });
  const shadowCatcher = new THREE.Mesh(shadowCatcherGeo, shadowCatcherMat);
  shadowCatcher.rotation.x = -Math.PI / 2;
  shadowCatcher.position.y = 0.0008;
  shadowCatcher.receiveShadow = true;
  shadowCatcher.renderOrder = -3;
  table.add(shadowCatcher);
  disposables.push(shadowCatcherGeo, shadowCatcherMat);

  /* sculpted snowdrift layer covering the flat card interior, leaving the outer border margin open */
  const snowLayer = createSnowLayer();
  table.add(snowLayer.group);
  disposables.push(snowLayer);

  /* soft contact AO & additive warm light-spill discs resting on top of the snow */
  const aoTexture = radialTexture((r) => 0.44 * Math.pow(1 - r, 2.2), [32, 46, 82]);
  const aoGeometry = new THREE.CircleGeometry(1, 24);
  const aoMaterial = new THREE.MeshBasicMaterial({ map: aoTexture, transparent: true, depthWrite: false });
  disposables.push(aoTexture, aoGeometry, aoMaterial);

  const spillTexture = radialTexture((r) => 0.30 * Math.pow(1 - r, 2.3), [255, 255, 255]);
  const spillGeometry = new THREE.CircleGeometry(1, 20);
  disposables.push(spillTexture, spillGeometry);

  /* ---------- standing models nestled into the snowdrifts ---------- */
  type Standing = {
    item: Item;
    baseY: number;
    pivot: THREE.Group;
    shadow: THREE.Mesh | null;
    spill: THREE.Mesh | null;
    spillMat: THREE.MeshBasicMaterial | null;
    at: number;
    phase: number;
    popped: boolean;
  };

  const standing: Standing[] = ITEMS.map((item, i) => {
    const { mesh, height } = piece(item.piece);
    const k = item.height / height;
    const baseY = (item.lift ?? 0) + snowSurfaceY(item.x, item.z) - 0.003;

    const pivot = new THREE.Group();
    pivot.position.set(item.x, baseY, item.z);
    const turned = new THREE.Group();
    turned.rotation.set(0, item.turn ?? 0, item.lean ?? 0);
    turned.scale.setScalar(k);

    if (actors[item.piece]) {
      turned.add(actors[item.piece]);
    } else {
      const body = mesh.clone();
      body.castShadow = !item.lift;
      body.receiveShadow = true;
      if (item.piece === "lightString") body.material = bulbGlow;
      if (item.piece === "star") body.material = starGlow;
      turned.add(body);
    }

    if (item.piece === "tree") {
      const lights = piece("treeLights").mesh.clone();
      lights.material = bulbGlow;
      turned.add(lights);

      /* crown the central hero tree with a glowing golden star topper */
      if (i === 0) {
        const starPiece = piece("star");
        const starHolder = new THREE.Group();
        const starMesh = starPiece.mesh.clone();
        starMesh.material = starGlow;
        starHolder.add(starMesh);
        /* keep starMesh's quantized local transform intact; scale/position the wrapper cleanly */
        const starScale = (0.058 / starPiece.height) / k;
        starHolder.scale.setScalar(starScale);
        starHolder.position.set(0, height * 0.95, 0);
        turned.add(starHolder);
      }
    }

    pivot.add(turned);
    table.add(pivot);

    let shadow: THREE.Mesh | null = null;
    if (!item.lift) {
      const size = new THREE.Box3().setFromObject(turned).getSize(new THREE.Vector3());
      const radius = Math.max(size.x, size.z) * 0.64;
      shadow = new THREE.Mesh(aoGeometry, aoMaterial);
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.set(item.x, baseY + 0.0045, item.z);
      shadow.scale.setScalar(radius);
      shadow.renderOrder = 1;
      table.add(shadow);
    }

    let spill: THREE.Mesh | null = null;
    let spillMat: THREE.MeshBasicMaterial | null = null;
    if (item.spillColor && item.spillSize) {
      spillMat = new THREE.MeshBasicMaterial({
        map: spillTexture,
        color: item.spillColor,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      disposables.push(spillMat);
      spill = new THREE.Mesh(spillGeometry, spillMat);
      spill.rotation.x = -Math.PI / 2;
      spill.position.set(item.x, baseY + 0.0055, item.z);
      spill.scale.setScalar(item.spillSize);
      spill.renderOrder = 2;
      table.add(spill);
    }

    const order = item.revealOrder ?? 0.4;
    return {
      item,
      baseY,
      pivot,
      shadow,
      spill,
      spillMat,
      at: 0.25 + order * (SPARK_TRAVEL - 0.35),
      phase: i * 1.65,
      popped: false,
    };
  });

  /* ---------- Santa's sleigh, waving Santa, gift sack & two prancing reindeer on the right snowdrift ---------- */
  const sleighBaseY = snowSurfaceY(SLEIGH_POS.x, SLEIGH_POS.z) - 0.003;
  const sleighPivot = new THREE.Group();
  sleighPivot.position.set(SLEIGH_POS.x, sleighBaseY, SLEIGH_POS.z);

  const sleighCrew = new THREE.Group();
  sleighCrew.rotation.y = SLEIGH_POS.turn;
  sleighCrew.scale.setScalar(SLEIGH_POS.scale);

  const aboard = (name: string, x: number, y: number, z: number, scale = 1) => {
    const obj = actors[name] ?? piece(name).mesh.clone();
    obj.castShadow = true;
    obj.receiveShadow = true;
    const seat = new THREE.Group();
    seat.position.set(x, y, z);
    seat.scale.setScalar(scale);
    seat.add(obj);
    sleighCrew.add(seat);
    return seat;
  };
  aboard("sleigh", 0, 0, 0, 1.0);
  const santaSeat = aboard("santa", 0, 0.42, -0.15, 0.86);
  santaSeat.rotation.y = 0.42; /* turn Santa slightly toward the reader as he waves */
  aboard("sack", 0, 0.48, -1.0, 0.78);
  const reindeerSpecs: [number, number][] = [
    [-0.44, 2.02],
    [0.44, 2.24],
  ];
  const cosTurn = Math.cos(SLEIGH_POS.turn);
  const sinTurn = Math.sin(SLEIGH_POS.turn);
  const reindeerBaseYs: number[] = [];
  const reindeerTeam = reindeerSpecs.map(([lx, lz]) => {
    /* match each reindeer's exact footing to the snowdrift height directly beneath its hooves */
    const sx = lx * SLEIGH_POS.scale;
    const sz = lz * SLEIGH_POS.scale;
    const wx = SLEIGH_POS.x + sx * cosTurn + sz * sinTurn;
    const wz = SLEIGH_POS.z - sx * sinTurn + sz * cosTurn;
    const localY = (snowSurfaceY(wx, wz) - snowSurfaceY(SLEIGH_POS.x, SLEIGH_POS.z)) / SLEIGH_POS.scale;
    reindeerBaseYs.push(localY);
    return aboard("reindeer", lx, localY, lz, 0.82);
  });

  /* delicate golden reins connecting the sleigh dash to each reindeer */
  const reins = createReins();
  sleighCrew.add(reins.group);
  disposables.push(reins);

  sleighPivot.add(sleighCrew);
  table.add(sleighPivot);

  /* warm golden spill beneath Santa's sleigh */
  const sleighSpillMat = new THREE.MeshBasicMaterial({
    map: spillTexture,
    color: "#ffbe55",
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const sleighSpill = new THREE.Mesh(spillGeometry, sleighSpillMat);
  sleighSpill.rotation.x = -Math.PI / 2;
  sleighSpill.position.set(SLEIGH_POS.x, sleighBaseY + 0.0055, SLEIGH_POS.z);
  sleighSpill.scale.setScalar(0.28);
  sleighSpill.renderOrder = 2;
  table.add(sleighSpill);
  disposables.push(sleighSpillMat);

  /* ---------- cozy procedural diorama props: corner lanterns, mini wooden fence, lamp post & snow pebbles ---------- */
  const cozyProps = createCozySnowProps();
  table.add(cozyProps.group);
  disposables.push(cozyProps);

  /* ---------- draped warm fairy-light wire along the top of the upright writing half ---------- */
  const topGarland = createTopGarlandWire();
  table.add(topGarland.mesh);
  disposables.push(topGarland);

  /* ---------- 4 corner anchor markers (shimmer briefly on lock-in, then vanish) ---------- */
  const cornerAnchors = createCornerAnchorMarkers();
  table.add(cornerAnchors.group);
  disposables.push(cornerAnchors);

  /* ---------- glowing 3D multi-coloured & warm golden fairy-light halos ---------- */
  const fairyLights = createFairyLights();
  table.add(fairyLights.points);
  disposables.push(fairyLights);

  /* ---------- magical festive sparkles ---------- */
  const dot = radialTexture((r) => Math.pow(1 - r, 2.2), [255, 255, 255]);
  const sparkPos = new Float32Array(SPARKS * 3);
  const sparkCol = new Float32Array(SPARKS * 3);
  const sparkVel = new Float32Array(SPARKS * 3);
  const sparkLife = new Float32Array(SPARKS);
  const sparkSpan = new Float32Array(SPARKS).fill(1);
  const sparkTint = new Float32Array(SPARKS * 3);
  const sparkGeometry = new THREE.BufferGeometry();
  sparkGeometry.setAttribute("position", new THREE.BufferAttribute(sparkPos, 3));
  sparkGeometry.setAttribute("color", new THREE.BufferAttribute(sparkCol, 3));
  const sparkMaterial = new THREE.PointsMaterial({
    map: dot,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const sparks = new THREE.Points(sparkGeometry, sparkMaterial);
  sparks.frustumCulled = false;
  sparks.renderOrder = 5;
  table.add(sparks);
  disposables.push(dot, sparkGeometry, sparkMaterial);

  const TINTS: [number, number, number][] = [
    [1.0, 0.85, 0.34], /* warm gold */
    [1.0, 0.96, 0.86], /* starlight white */
    [1.0, 0.52, 0.82], /* Milka Boo pink */
    [1.0, 0.42, 0.48], /* festive berry red */
    [0.55, 0.92, 1.0], /* icy snow blue */
  ];
  let nextSpark = 0;
  const emit = (x: number, y: number, z: number, spread: number, rise: number, span: number) => {
    const i = nextSpark;
    nextSpark = (nextSpark + 1) % SPARKS;
    sparkPos[i * 3] = x;
    sparkPos[i * 3 + 1] = y;
    sparkPos[i * 3 + 2] = z;
    sparkVel[i * 3] = (Math.random() - 0.5) * spread;
    sparkVel[i * 3 + 1] = rise * (0.45 + Math.random() * 0.85);
    sparkVel[i * 3 + 2] = (Math.random() - 0.5) * spread;
    sparkLife[i] = 1;
    sparkSpan[i] = span * (0.6 + Math.random() * 0.85);
    sparkTint.set(TINTS[(Math.random() * TINTS.length) | 0], i * 3);
  };

  /* ---------- lush swirling 3D snowfall over the entire winter wonderland ---------- */
  const snow3D = createSnow3D();
  table.add(snow3D.points);
  disposables.push(snow3D);

  const worldScale = new THREE.Vector3();
  const tintColor = new THREE.Color();
  let sparkDebt = 0;
  let twinkleDebt = 0;
  let sleighPopped = false;
  let fit = 1;

  function update(time: number, dt: number, presence: number, aspect: number, ambientLight?: CardLightSample) {
    fit = aspect / AR.card.aspect;
    root.visible = presence > 0.001;
    if (!root.visible) {
      for (const s of standing) s.popped = false;
      sleighPopped = false;
      return;
    }

    const t = presence * REVEAL;
    shadowCatcher.scale.set(1, fit, 1);
    for (const mixer of mixers) mixer.update(dt);

    /* gently adapt scene lighting balance to real room brightness & warmth */
    if (ambientLight) {
      const lumaScale = 0.90 + clamp01(ambientLight.luma) * 0.25;
      const maxC = Math.max(0.01, ambientLight.r, ambientLight.g, ambientLight.b);
      tintColor.setRGB(
        0.70 * 1.0 + 0.30 * (ambientLight.r / maxC),
        0.70 * 0.945 + 0.30 * (ambientLight.g / maxC),
        0.70 * 0.835 + 0.30 * (ambientLight.b / maxC),
      );
      keyLight.color.copy(tintColor);
      keyLight.intensity = 1.85 * lumaScale;
      hemi.intensity = 1.15 * lumaScale;
    }

    /* warm cosy point lights breathing softly like real candlelight & lanterns */
    const lit = clamp01(presence * 2.1);
    treeWarmLight.intensity = lit * (1.05 + 0.24 * Math.sin(time * 2.8));
    treeWarmLight.position.z = -0.05 * fit;
    leftLanternLight.intensity = lit * (0.85 + 0.16 * Math.sin(time * 5.2 + 0.7) + 0.08 * Math.sin(time * 11.3));
    leftLanternLight.position.z = 0.17 * fit;
    rightLanternLight.intensity = lit * (0.85 + 0.16 * Math.sin(time * 4.7 + 2.4) + 0.08 * Math.sin(time * 10.7));
    rightLanternLight.position.z = 0.17 * fit;
    topGarlandLight.intensity = lit * (0.72 + 0.16 * Math.sin(time * 2.4 + 1.5));
    topGarlandLight.position.set(0, topGarlandY(0, fit) - 0.04, -HZ * fit * 0.86);

    /* scale point sizes to the card's current world size */
    root.getWorldScale(worldScale);
    sparkMaterial.size = 0.044 * worldScale.x;

    /* sculpted snow blanket blooms smoothly upward out of the card first */
    const snowGrown = smoothstep(0, SNOW_BLOOM, t);
    snowLayer.update(snowGrown, fit);

    /* magical swirling entrance sparkles while the diorama wakes up */
    if (t < SPARK_TRAVEL) {
      sparkDebt += dt * 150;
      while (sparkDebt >= 1) {
        sparkDebt--;
        const ang = (t / SPARK_TRAVEL) * Math.PI * 5 + Math.random() * 1.4;
        const rad = 0.08 + (t / SPARK_TRAVEL) * 0.36;
        const sx = Math.cos(ang) * rad;
        const sz = Math.sin(ang) * rad * (SNOW_HZ / SNOW_HX);
        emit(sx, snowSurfaceY(sx, sz) + 0.025, sz * fit, 0.12, 0.14, 0.72);
      }
    }

    /* pop up each standing model from its spot on the snowdrifts */
    for (const s of standing) {
      const grown = clamp01((t - s.at) / POP);
      const k = grown <= 0 ? 0.0001 : easeOutBack(grown);
      s.pivot.scale.set(k, k, k);
      s.pivot.rotation.y = (1 - grown) * -1.1;
      s.pivot.position.x = s.item.x;
      s.pivot.position.z = s.item.z * fit;

      if (s.item.lively && grown >= 1) {
        const amp = s.item.piece === "cow" ? 0.048 : 0.062;
        const spd = s.item.piece === "cow" ? 2.1 : 2.35;
        s.pivot.rotation.z = Math.sin(time * spd + s.phase) * amp;
        s.pivot.position.y = s.baseY * snowGrown + Math.abs(Math.sin(time * spd + s.phase)) * 0.0055;
      } else {
        s.pivot.rotation.z = 0;
        s.pivot.position.y = s.baseY * snowGrown;
      }

      if (s.shadow) {
        s.shadow.visible = grown > 0.05;
        s.shadow.position.y = s.baseY * snowGrown + 0.0045;
        s.shadow.position.z = s.item.z * fit;
      }
      if (s.spill && s.spillMat) {
        s.spill.visible = grown > 0.05;
        s.spill.position.y = s.baseY * snowGrown + 0.0055;
        s.spill.position.z = s.item.z * fit;
        const pulse = 0.8 + 0.2 * Math.sin(time * 2.5 + s.phase);
        s.spillMat.opacity = grown * 0.52 * pulse;
      }

      if (grown > 0 && !s.popped) {
        s.popped = true;
        for (let i = 0; i < 6; i++) {
          emit(s.item.x, s.baseY + s.item.height * 0.28, s.item.z * fit, 0.20, 0.18, 0.62);
        }
      }
      if (grown <= 0) s.popped = false;
    }

    /* Santa's sleigh, waving Santa & gently prancing reindeer on the right snowdrift */
    const sleighGrown = clamp01((t - SLEIGH_AT) / 0.55);
    const sk = sleighGrown <= 0 ? 0.0001 : easeOutBack(sleighGrown);
    sleighPivot.scale.set(sk, sk, sk);
    sleighPivot.position.set(SLEIGH_POS.x, sleighBaseY * snowGrown, SLEIGH_POS.z * fit);
    sleighPivot.rotation.y = (1 - sleighGrown) * 0.65;
    sleighSpill.visible = sleighGrown > 0.05;
    sleighSpill.position.set(SLEIGH_POS.x, sleighBaseY * snowGrown + 0.0055, SLEIGH_POS.z * fit);
    sleighSpillMat.opacity = sleighGrown * 0.48 * (0.85 + 0.15 * Math.sin(time * 2.9));
    reindeerTeam.forEach((deer, i) => {
      /* subtle joyful prancing / nodding on the snow */
      const step = Math.max(0, Math.sin(time * 3.6 + i * 1.8));
      deer.rotation.x = Math.sin(time * 2.4 + i * 1.5) * 0.07;
      deer.position.y = reindeerBaseYs[i] + step * step * 0.075;
    });
    if (sleighGrown > 0 && !sleighPopped) {
      sleighPopped = true;
      for (let i = 0; i < 10; i++) {
        emit(SLEIGH_POS.x - 0.04, sleighBaseY + 0.09, SLEIGH_POS.z * fit, 0.24, 0.18, 0.7);
      }
    }
    if (sleighGrown <= 0) sleighPopped = false;

    /* cozy corner lanterns, wooden fence, lamp post & snow-capped pebbles */
    cozyProps.update(time, t, snowGrown, fit);

    /* draped warm fairy-light wire across the top of the upright writing half */
    const garlandVis = smoothstep(GARLAND_AT, GARLAND_AT + 0.45, t);
    topGarland.update(garlandVis, fit);

    const shadowAlpha = clamp01(presence * 2.8);
    aoMaterial.opacity = shadowAlpha * 0.85;
    shadowCatcherMat.opacity = 0.24 * shadowAlpha;

    /* vivid glowing bulbs & golden star */
    bulbGlow.emissiveIntensity = t < 0.5 ? 0.6 : 1.55 + 0.55 * Math.sin(time * 3.4);
    starGlow.emissiveIntensity = 1.0 + 0.45 * Math.sin(time * 4.2);

    /* 4 corner anchor brackets shimmer crisply on lock-in, then fade out */
    cornerAnchors.update(time, t, fit);

    /* glowing 3D fairy-light halos (top garland + trees + lanterns + sleigh runners) */
    fairyLights.update(time, t, snowGrown, fit, worldScale.x);

    /* gentle continuous magical twinkles floating up from the snow & tree */
    if (t >= SPARK_TRAVEL * 0.7) {
      twinkleDebt += dt * 13;
      while (twinkleDebt >= 1) {
        twinkleDebt--;
        const rx = (Math.random() - 0.5) * SNOW_HX * 1.8;
        const rz = (Math.random() - 0.5) * SNOW_HZ * 1.8;
        emit(rx, snowSurfaceY(rx, rz) + Math.random() * 0.18, rz * fit, 0.03, 0.06, 1.25);
      }
    }

    for (let i = 0; i < SPARKS; i++) {
      if (sparkLife[i] <= 0) continue;
      sparkLife[i] = Math.max(0, sparkLife[i] - dt / sparkSpan[i]);
      sparkPos[i * 3] += sparkVel[i * 3] * dt;
      sparkPos[i * 3 + 1] += sparkVel[i * 3 + 1] * dt;
      sparkPos[i * 3 + 2] += sparkVel[i * 3 + 2] * dt;
      const life = sparkLife[i];
      const shine = Math.min(1, (1 - life) * 8) * life * (0.78 + 0.22 * Math.sin(time * 28 + i));
      sparkCol[i * 3] = sparkTint[i * 3] * shine;
      sparkCol[i * 3 + 1] = sparkTint[i * 3 + 1] * shine;
      sparkCol[i * 3 + 2] = sparkTint[i * 3 + 2] * shine;
    }
    sparkGeometry.attributes.position.needsUpdate = true;
    sparkGeometry.attributes.color.needsUpdate = true;

    /* rich swirling 3D snow across the whole diorama */
    snow3D.update(time, dt, clamp01(presence * 1.8), fit, worldScale.x);
  }

  return {
    root,
    revealSeconds: REVEAL,
    update,
    dispose() {
      for (const mixer of mixers) mixer.stopAllAction();
      for (const d of new Set(disposables)) d.dispose();
    },
  };
}

/* ---------- sculpted 3D snowdrift blanket (inset cleanly inside the card's border) ---------- */

type SnowLayer = {
  group: THREE.Group;
  update(grown: number, fit: number): void;
  dispose(): void;
};

function createSnowLayer(): SnowLayer {
  const segX = 56;
  const segZ = 40;
  const cols = segX + 1;
  const rows = segZ + 1;
  const vertCount = cols * rows;

  const positions = new Float32Array(vertCount * 3);
  const colors = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);

  /* superellipse mapping maps [-1, 1]^2 smoothly onto a rounded-corner card inset with zero jagged apron */
  const P = 7;
  for (let iz = 0; iz < rows; iz++) {
    const v = (iz / segZ) * 2 - 1;
    for (let ix = 0; ix < cols; ix++) {
      const u = (ix / segX) * 2 - 1;
      const rInf = Math.max(Math.abs(u), Math.abs(v));
      const rP = Math.pow(Math.pow(Math.abs(u), P) + Math.pow(Math.abs(v), P), 1 / P);
      const squircle = rP > 1e-6 ? rInf / rP : 1;

      const x = u * squircle * SNOW_HX;
      const z = v * squircle * SNOW_HZ;
      const isBorder = ix === 0 || ix === segX || iz === 0 || iz === segZ;
      const y = isBorder ? 0.0004 : snowSurfaceY(x, z);

      const idx = iz * cols + ix;
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;

      uvs[idx * 2] = (x / SNOW_HX) * 2.5;
      uvs[idx * 2 + 1] = (z / SNOW_HZ) * 2.0;

      /* subtle icy-blue tint in lower snow valleys & pure warm-white snow crests */
      const crest = clamp01(y / 0.036);
      const warmCenter = Math.exp(-((x * x) / 0.14 + (z * z) / 0.10)) * 0.04;
      colors[idx * 3] = 0.89 + 0.11 * crest + warmCenter;
      colors[idx * 3 + 1] = 0.925 + 0.075 * crest + warmCenter * 0.5;
      colors[idx * 3 + 2] = 0.985 + 0.015 * crest;
    }
  }

  const indices: number[] = [];
  for (let iz = 0; iz < segZ; iz++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iz * cols + ix;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const sparkleTex = createSnowSparkleTexture();
  const mat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    vertexColors: true,
    roughness: 0.72,
    roughnessMap: sparkleTex,
    bumpMap: sparkleTex,
    bumpScale: 0.004,
    metalness: 0.03,
    envMapIntensity: 0.85,
  });

  const snowMesh = new THREE.Mesh(geo, mat);
  snowMesh.receiveShadow = true;
  snowMesh.castShadow = false;

  const group = new THREE.Group();
  group.add(snowMesh);

  return {
    group,
    update(grown, fit) {
      group.visible = grown > 0.005;
      const xy = 0.88 + 0.12 * grown;
      group.scale.set(xy, Math.max(0.001, grown), xy * fit);
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      sparkleTex.dispose();
    },
  };
}

/** Procedural tileable snow micro-grain & crystalline glint texture. */
function createSnowSparkleTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(size, size);
  const d = img.data;
  /* deterministic hash for crisp, repeatable snow grain + micro ice sparkles */
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < size * size; i++) {
    const base = 175 + Math.floor(rand() * 55);
    /* occasional low-roughness ice crystal glint */
    const glint = rand() > 0.972 ? 60 : base;
    d[i * 4] = glint;
    d[i * 4 + 1] = glint;
    d[i * 4 + 2] = glint;
    d[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/* ---------- golden reins between Santa's sleigh and the two reindeer ---------- */

function createReins() {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: "#e6b85c",
    metalness: 0.65,
    roughness: 0.35,
  });
  const geos: THREE.BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.28, 0.72, 0.72),
      new THREE.Vector3(side * 0.38, 0.56, 1.38),
      new THREE.Vector3(side * 0.44, 0.78, side < 0 ? 1.92 : 2.12),
    ]);
    const geo = new THREE.TubeGeometry(curve, 12, 0.022, 5, false);
    geos.push(geo);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    group.add(mesh);
  }
  return {
    group,
    dispose() {
      mat.dispose();
      for (const g of geos) g.dispose();
    },
  };
}

/* ---------- cozy procedural props: front lanterns, mini wooden fence, lamp post & snow pebbles ---------- */

type CozyProps = {
  group: THREE.Group;
  update(time: number, revealTime: number, snowGrown: number, fit: number): void;
  dispose(): void;
};

function createCozySnowProps(): CozyProps {
  const group = new THREE.Group();
  const disposables: { dispose(): void }[] = [];

  const ironMat = new THREE.MeshStandardMaterial({ color: "#26232b", roughness: 0.52, metalness: 0.55 });
  const woodMat = new THREE.MeshStandardMaterial({ color: "#7a4d2e", roughness: 0.82, metalness: 0.04 });
  const rockMat = new THREE.MeshStandardMaterial({ color: "#685950", roughness: 0.88, metalness: 0.02 });
  const snowCapMat = new THREE.MeshStandardMaterial({ color: "#f9fbff", roughness: 0.74, metalness: 0.02 });
  const amberGlassMat = new THREE.MeshStandardMaterial({
    color: "#ffd98a",
    emissive: "#ff9b26",
    emissiveIntensity: 2.3,
    roughness: 0.18,
    metalness: 0.05,
  });
  disposables.push(ironMat, woodMat, rockMat, snowCapMat, amberGlassMat);

  /* shared low-poly geometries */
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 8);
  const coneGeo = new THREE.ConeGeometry(1, 1, 4);
  const sphereGeo = new THREE.SphereGeometry(1, 10, 8);
  const spillTex = radialTexture((r) => 0.42 * Math.pow(1 - r, 2.2), [255, 180, 68]);
  const spillGeo = new THREE.CircleGeometry(1, 20);
  const spillMat = new THREE.MeshBasicMaterial({
    map: spillTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.push(boxGeo, cylGeo, coneGeo, sphereGeo, spillTex, spillGeo, spillMat);

  type Entry = {
    pivot: THREE.Group;
    x: number;
    z: number;
    baseY: number;
    at: number;
    spill?: THREE.Mesh;
  };
  const entries: Entry[] = [];

  const addLantern = (x: number, z: number, scale: number, at: number) => {
    const baseY = snowSurfaceY(x, z) - 0.002;
    const pivot = new THREE.Group();
    const lantern = new THREE.Group();
    lantern.scale.setScalar(scale);

    /* iron plinth */
    const base = new THREE.Mesh(boxGeo, ironMat);
    base.scale.set(0.76, 0.14, 0.76);
    base.position.y = 0.07;
    base.castShadow = true;
    lantern.add(base);

    /* glowing warm glass lantern body */
    const glass = new THREE.Mesh(boxGeo, amberGlassMat);
    glass.scale.set(0.56, 0.72, 0.56);
    glass.position.y = 0.48;
    lantern.add(glass);

    /* 4 corner iron posts */
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const post = new THREE.Mesh(boxGeo, ironMat);
        post.scale.set(0.08, 0.78, 0.08);
        post.position.set(sx * 0.30, 0.49, sz * 0.30);
        lantern.add(post);
      }
    }

    /* pitched iron roof */
    const roof = new THREE.Mesh(coneGeo, ironMat);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(0.66, 0.34, 0.66);
    roof.position.y = 1.03;
    roof.castShadow = true;
    lantern.add(roof);

    /* fluffy snow cap perched on the roof */
    const snowCap = new THREE.Mesh(sphereGeo, snowCapMat);
    snowCap.scale.set(0.46, 0.16, 0.46);
    snowCap.position.y = 1.12;
    lantern.add(snowCap);

    pivot.add(lantern);
    group.add(pivot);

    const spill = new THREE.Mesh(spillGeo, spillMat);
    spill.rotation.x = -Math.PI / 2;
    spill.scale.setScalar(0.19);
    spill.renderOrder = 2;
    group.add(spill);

    entries.push({ pivot, x, z, baseY, at, spill });
  };

  /* Front-left & front-right glowing corner lanterns (matching mockup) */
  addLantern(-0.355, 0.192, 0.056, 0.92);
  addLantern(0.355, 0.192, 0.056, 0.98);

  /* Cozy wooden fence with snow caps on the left foreground */
  {
    const x = -0.295;
    const z = 0.145;
    const baseY = snowSurfaceY(x, z) - 0.002;
    const pivot = new THREE.Group();
    const fence = new THREE.Group();
    fence.rotation.y = 0.24;

    for (const px of [-0.044, 0, 0.044]) {
      const post = new THREE.Mesh(boxGeo, woodMat);
      post.scale.set(0.011, 0.056, 0.011);
      post.position.set(px, 0.028, 0);
      post.castShadow = true;
      fence.add(post);

      const cap = new THREE.Mesh(sphereGeo, snowCapMat);
      cap.scale.set(0.0085, 0.0055, 0.0085);
      cap.position.set(px, 0.058, 0);
      fence.add(cap);
    }
    for (const ry of [0.022, 0.042]) {
      const rail = new THREE.Mesh(boxGeo, woodMat);
      rail.scale.set(0.098, 0.008, 0.006);
      rail.position.set(0, ry, 0);
      rail.castShadow = true;
      fence.add(rail);
    }
    const snowRail = new THREE.Mesh(boxGeo, snowCapMat);
    snowRail.scale.set(0.094, 0.005, 0.008);
    snowRail.position.set(0, 0.048, 0);
    fence.add(snowRail);

    pivot.add(fence);
    group.add(pivot);
    entries.push({ pivot, x, z, baseY, at: 0.84 });
  }

  /* Vintage snowy lamp post standing right behind the wooden fence */
  {
    const x = -0.335;
    const z = 0.125;
    const baseY = snowSurfaceY(x, z) - 0.002;
    const pivot = new THREE.Group();

    const pole = new THREE.Mesh(cylGeo, ironMat);
    pole.scale.set(0.0045, 0.125, 0.0045);
    pole.position.y = 0.062;
    pole.castShadow = true;
    pivot.add(pole);

    const head = new THREE.Mesh(boxGeo, amberGlassMat);
    head.scale.set(0.020, 0.028, 0.020);
    head.position.y = 0.136;
    pivot.add(head);

    const topRoof = new THREE.Mesh(coneGeo, ironMat);
    topRoof.rotation.y = Math.PI / 4;
    topRoof.scale.set(0.022, 0.015, 0.022);
    topRoof.position.y = 0.156;
    pivot.add(topRoof);

    const topSnow = new THREE.Mesh(sphereGeo, snowCapMat);
    topSnow.scale.set(0.015, 0.007, 0.015);
    topSnow.position.y = 0.163;
    pivot.add(topSnow);

    group.add(pivot);
    entries.push({ pivot, x, z, baseY, at: 0.88 });
  }

  /* Snow-capped foreground pebbles/stones (matching mockup) */
  const pebbles: [number, number, number, number][] = [
    [-0.278, 0.208, 0.024, 0.96],
    [-0.225, 0.222, 0.016, 1.02],
    [0.292, 0.205, 0.019, 1.04],
  ];
  for (const [x, z, r, at] of pebbles) {
    const baseY = snowSurfaceY(x, z) - 0.003;
    const pivot = new THREE.Group();
    const stone = new THREE.Mesh(sphereGeo, rockMat);
    stone.scale.set(r * 1.15, r * 0.72, r * 0.95);
    stone.position.y = r * 0.35;
    stone.castShadow = true;
    stone.receiveShadow = true;
    pivot.add(stone);

    const snowTop = new THREE.Mesh(sphereGeo, snowCapMat);
    snowTop.scale.set(r * 1.05, r * 0.45, r * 0.90);
    snowTop.position.y = r * 0.66;
    snowTop.receiveShadow = true;
    pivot.add(snowTop);

    group.add(pivot);
    entries.push({ pivot, x, z, baseY, at });
  }

  return {
    group,
    update(time, revealTime, snowGrown, fit) {
      const flicker = 2.05 + 0.38 * Math.sin(time * 5.8) + 0.18 * Math.sin(time * 13.1);
      amberGlassMat.emissiveIntensity = flicker;

      let maxLanternGrown = 0;
      for (const e of entries) {
        const grown = clamp01((revealTime - e.at) / 0.42);
        const k = grown <= 0 ? 0.0001 : easeOutBack(grown);
        e.pivot.scale.set(k, k, k);
        e.pivot.position.set(e.x, e.baseY * snowGrown, e.z * fit);
        if (e.spill) {
          maxLanternGrown = Math.max(maxLanternGrown, grown);
          e.spill.visible = grown > 0.05;
          e.spill.position.set(e.x, e.baseY * snowGrown + 0.0055, e.z * fit);
        }
      }
      spillMat.opacity = maxLanternGrown * (0.68 + 0.12 * Math.sin(time * 5.2));
    },
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}

/* ---------- draped dark catenary cord along the top of the upright writing half ---------- */

type TopGarlandWire = {
  mesh: THREE.Mesh;
  update(vis: number, fit: number): void;
  dispose(): void;
};

function createTopGarlandWire(): TopGarlandWire {
  const segs = 48;
  const vertCount = (segs + 1) * 2;
  const pos = new Float32Array(vertCount * 3);
  const indices: number[] = [];
  for (let i = 0; i < segs; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, c, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setIndex(indices);
  const mat = new THREE.MeshBasicMaterial({
    color: "#2b2420",
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;

  const halfThick = 0.0024;
  return {
    mesh,
    update(vis, fit) {
      mesh.visible = vis > 0.01;
      mat.opacity = vis * 0.85;
      if (!mesh.visible) return;
      const z = -HZ * fit + 0.008;
      for (let i = 0; i <= segs; i++) {
        const x = -0.46 + (i / segs) * 0.92;
        const y = topGarlandY(x, fit);
        const topIdx = i * 2;
        const botIdx = topIdx + 1;
        pos[topIdx * 3] = x;
        pos[topIdx * 3 + 1] = y + halfThick;
        pos[topIdx * 3 + 2] = z;
        pos[botIdx * 3] = x;
        pos[botIdx * 3 + 1] = y - halfThick;
        pos[botIdx * 3 + 2] = z;
      }
      geo.attributes.position.needsUpdate = true;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}

/* ---------- 4 corner anchor markers (shimmer crisply on lock-in, then fade out) ---------- */

type CornerAnchorMarkers = {
  group: THREE.Group;
  update(time: number, revealTime: number, fit: number): void;
  dispose(): void;
};

function createCornerAnchorMarkers(): CornerAnchorMarkers {
  const group = new THREE.Group();
  const arm = 0.075;
  const thick = 0.010;
  const cornerSigns: [number, number][] = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];

  const barGeo = new THREE.PlaneGeometry(1, 1);
  const dotGeo = new THREE.CircleGeometry(0.012, 16);
  const bracketMat = new THREE.MeshBasicMaterial({
    color: "#ffe27a",
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const dotMat = new THREE.MeshBasicMaterial({
    color: "#ff85c8",
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const corners = cornerSigns.map(([sx, sz]) => {
    const c = new THREE.Group();
    const hBar = new THREE.Mesh(barGeo, bracketMat);
    hBar.rotation.x = -Math.PI / 2;
    hBar.scale.set(arm, thick, 1);
    hBar.position.set(-sx * (arm * 0.5), 0.004, 0);
    c.add(hBar);

    const vBar = new THREE.Mesh(barGeo, bracketMat);
    vBar.rotation.x = -Math.PI / 2;
    vBar.scale.set(thick, arm, 1);
    vBar.position.set(0, 0.004, -sz * (arm * 0.5));
    c.add(vBar);

    const node = new THREE.Mesh(dotGeo, dotMat);
    node.rotation.x = -Math.PI / 2;
    node.position.set(0, 0.0045, 0);
    c.add(node);

    c.renderOrder = 2;
    group.add(c);
    return { c, sx, sz };
  });

  return {
    group,
    update(time, revealTime, fit) {
      const fadeIn = clamp01(revealTime / 0.22);
      const fadeOut = 1 - clamp01((revealTime - 0.72) / 0.75);
      const vis = fadeIn * fadeOut;
      group.visible = vis > 0.005;
      if (!group.visible) return;

      const pulse = 0.85 + 0.15 * Math.sin(time * 9);
      const snap = 1 + (1 - fadeIn) * 0.06;
      bracketMat.opacity = vis * 0.85 * pulse;
      dotMat.opacity = vis * 0.9;

      for (const { c, sx, sz } of corners) {
        c.position.set(sx * HX * snap, 0, sz * HZ * fit * snap);
      }
    },
    dispose() {
      barGeo.dispose();
      dotGeo.dispose();
      bracketMat.dispose();
      dotMat.dispose();
    },
  };
}

/* ---------- glowing 3D warm fairy lights: top garland, trees, lanterns & sleigh trim ---------- */

type FairyLights = {
  points: THREE.Points;
  update(time: number, revealTime: number, snowGrown: number, fit: number, worldScale: number): void;
  dispose(): void;
};

function createFairyLights(): FairyLights {
  type Bulb = {
    x: number;
    y: number;
    z: number;
    color: [number, number, number];
    size: number;
    phase: number;
    at: number;
    kind: "garland" | "snow";
  };
  const bulbs: Bulb[] = [];

  const WARM_GOLD: [number, number, number] = [1.0, 0.84, 0.34];
  const AMBER: [number, number, number] = [1.0, 0.68, 0.24];
  const TREE_PALETTE: [number, number, number][] = [
    [1.0, 0.86, 0.32], /* warm gold */
    [1.0, 0.30, 0.42], /* ruby red */
    [1.0, 0.72, 0.26], /* cozy amber */
    [1.0, 0.50, 0.80], /* Milka Boo pink */
    [0.34, 0.94, 0.66], /* emerald */
  ];

  /* 1. Draped warm golden fairy lights along the top edge of the upright writing half */
  const garlandCount = 21;
  for (let i = 0; i < garlandCount; i++) {
    const u = i / (garlandCount - 1);
    const x = -0.46 + u * 0.92;
    bulbs.push({
      x,
      y: 0, /* computed dynamically from topGarlandY(x, fit) */
      z: -HZ + 0.008,
      color: i % 3 === 0 ? AMBER : WARM_GOLD,
      size: i === 0 || i === garlandCount - 1 ? 0.088 : 0.068,
      phase: i * 0.9,
      at: GARLAND_AT + u * 0.32,
      kind: "garland",
    });
  }

  /* 2. Glowing golden star topper & warm festive lights spiraling round the trees */
  TREE_LIGHTS.forEach((tr, ti) => {
    const baseY = snowSurfaceY(tr.x, tr.z) - 0.003;
    const at = 0.25 + tr.order * (SPARK_TRAVEL - 0.35) + 0.15;

    if (tr.hero) {
      /* radiant star halo crowning the grand central Christmas tree */
      bulbs.push({
        x: tr.x,
        y: baseY + tr.h * 1.03,
        z: tr.z,
        color: [1.0, 0.92, 0.44],
        size: 0.165,
        phase: 0.4,
        at,
        kind: "snow",
      });
    }

    const count = tr.hero ? 14 : 6;
    for (let k = 0; k < count; k++) {
      const frac = 0.20 + (k / (count - 1)) * 0.68;
      const rad = (1 - frac) * tr.h * 0.36 + 0.012;
      const ang = k * 2.25 + ti * 1.4;
      bulbs.push({
        x: tr.x + Math.cos(ang) * rad,
        y: baseY + tr.h * frac,
        z: tr.z + Math.sin(ang) * rad,
        color: tr.hero ? TREE_PALETTE[k % TREE_PALETTE.length] : WARM_GOLD,
        size: tr.hero ? 0.056 : 0.044,
        phase: k * 1.25 + ti,
        at,
        kind: "snow",
      });
    }
  });

  /* 3. Warm candle glow halos inside the 2 front corner lanterns & left lamp post */
  const lanternHalos: [number, number, number, number, number][] = [
    [-0.355, 0.028, 0.192, 0.125, 0.92],
    [0.355, 0.028, 0.192, 0.125, 0.98],
    [-0.335, 0.136, 0.125, 0.095, 0.88],
  ];
  lanternHalos.forEach(([x, dy, z, size, at], i) => {
    bulbs.push({
      x,
      y: snowSurfaceY(x, z) + dy,
      z,
      color: AMBER,
      size,
      phase: i * 2.1,
      at,
      kind: "snow",
    });
  });

  /* 4. Subtle warm fairy-light trim along Santa's sleigh */
  for (let i = 0; i < 5; i++) {
    const u = i / 4 - 0.5;
    const lx = SLEIGH_POS.x + Math.sin(SLEIGH_POS.turn) * u * 0.16;
    const lz = SLEIGH_POS.z + Math.cos(SLEIGH_POS.turn) * u * 0.16;
    bulbs.push({
      x: lx,
      y: snowSurfaceY(SLEIGH_POS.x, SLEIGH_POS.z) + 0.032 + Math.abs(u) * 0.018,
      z: lz,
      color: WARM_GOLD,
      size: 0.042,
      phase: i * 1.4,
      at: SLEIGH_AT + 0.25,
      kind: "snow",
    });
  }

  const n = bulbs.length;
  const pos = new Float32Array(n * 3);
  const col = new Float32Array(n * 3);
  const sizes = new Float32Array(n);
  const phases = new Float32Array(n);
  const vis = new Float32Array(n);

  for (let i = 0; i < n; i++) {
    pos[i * 3] = bulbs[i].x;
    pos[i * 3 + 1] = bulbs[i].y;
    pos[i * 3 + 2] = bulbs[i].z;
    col.set(bulbs[i].color, i * 3);
    sizes[i] = bulbs[i].size;
    phases[i] = bulbs[i].phase;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
  geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
  geo.setAttribute("aVis", new THREE.BufferAttribute(vis, 1));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uScale: { value: 300 },
    },
    vertexShader: `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      attribute float aVis;
      uniform float uTime;
      uniform float uScale;
      varying vec3 vColor;
      varying float vPulse;
      void main() {
        vColor = aColor;
        float twinkle = 0.72 + 0.28 * sin(uTime * 3.6 + aPhase);
        vPulse = twinkle * aVis;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float dist = max(0.2, -mv.z);
        gl_PointSize = clamp((aSize * uScale * (0.88 + 0.18 * twinkle)) / dist, 0.0, 100.0) * step(0.01, aVis);
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vPulse;
      void main() {
        vec2 d = gl_PointCoord - 0.5;
        float r = length(d) * 2.0;
        if (r > 1.0) discard;
        float core = exp(-r * r * 14.0);
        float halo = pow(1.0 - r, 2.3) * 0.72;
        float star = (exp(-abs(d.x) * 18.0 - r * 3.8) + exp(-abs(d.y) * 18.0 - r * 3.8)) * (1.0 - r);
        vec3 rgb = vColor * (halo + star * 0.30) + vec3(1.0, 0.98, 0.92) * core * 0.95;
        gl_FragColor = vec4(rgb * vPulse, 1.0);
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 4;

  return {
    points,
    update(time, revealTime, snowGrown, fit, worldScale) {
      mat.uniforms.uTime.value = time;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      mat.uniforms.uScale.value = worldScale * window.innerHeight * dpr * 0.52;
      for (let i = 0; i < n; i++) {
        const b = bulbs[i];
        if (b.kind === "garland") {
          pos[i * 3 + 1] = topGarlandY(b.x, fit);
          pos[i * 3 + 2] = -HZ * fit + 0.008;
        } else {
          pos[i * 3 + 1] = b.y * (0.5 + 0.5 * snowGrown);
          pos[i * 3 + 2] = b.z * fit;
        }
        vis[i] = clamp01((revealTime - b.at) / 0.38);
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.aVis.needsUpdate = true;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}

/* ---------- lush multi-sized 3D snowfall across the entire diorama ---------- */

type Snow3D = {
  points: THREE.Points;
  update(time: number, dt: number, opacity: number, fit: number, worldScale: number): void;
  dispose(): void;
};

function createSnow3D(): Snow3D {
  const pos = new Float32Array(SNOW_COUNT * 3);
  const baseZ = new Float32Array(SNOW_COUNT);
  const speed = new Float32Array(SNOW_COUNT);
  const size = new Float32Array(SNOW_COUNT);
  const phase = new Float32Array(SNOW_COUNT);
  const alpha = new Float32Array(SNOW_COUNT);

  const spawn = (i: number, y: number) => {
    const x = (Math.random() - 0.5) * 1.38;
    const z = (Math.random() - 0.5) * (2 * HZ + 0.36);
    pos[i * 3] = x;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = z;
    baseZ[i] = z;
    const big = Math.random();
    size[i] = 0.010 + big * big * 0.022;
    speed[i] = 0.052 + (1 - big * 0.4) * 0.08;
    phase[i] = Math.random() * Math.PI * 2;
  };
  for (let i = 0; i < SNOW_COUNT; i++) spawn(i, Math.random() * 0.78);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  geo.setAttribute("aAlpha", new THREE.BufferAttribute(alpha, 1));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    uniforms: {
      uOpacity: { value: 0 },
      uScale: { value: 300 },
    },
    vertexShader: `
      attribute float aSize;
      attribute float aAlpha;
      uniform float uScale;
      varying float vAlpha;
      void main() {
        vAlpha = aAlpha;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float dist = max(0.2, -mv.z);
        gl_PointSize = clamp((aSize * uScale) / dist, 1.5, 38.0);
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      varying float vAlpha;
      void main() {
        vec2 d = gl_PointCoord - 0.5;
        float r = length(d) * 2.0;
        if (r > 1.0) discard;
        float soft = smoothstep(1.0, 0.14, r);
        float core = exp(-r * r * 6.0);
        vec3 col = mix(vec3(0.92, 0.96, 1.0), vec3(1.0), core);
        gl_FragColor = vec4(col, (soft * 0.78 + core * 0.22) * vAlpha * uOpacity);
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 3;

  return {
    points,
    update(time, dt, opacity, fit, worldScale) {
      mat.uniforms.uOpacity.value = opacity;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      mat.uniforms.uScale.value = worldScale * window.innerHeight * dpr * 0.52;

      for (let i = 0; i < SNOW_COUNT; i++) {
        const y = pos[i * 3 + 1] - speed[i] * dt;
        const p = phase[i];
        const x = pos[i * 3] + Math.sin(time * 1.15 + p) * 0.03 * dt;
        const zOff = Math.cos(time * 0.85 + p * 1.3) * 0.022;
        if (y < 0.01) {
          spawn(i, 0.76 + Math.random() * 0.08);
        } else {
          pos[i * 3] = x;
          pos[i * 3 + 1] = y;
        }
        pos[i * 3 + 2] = (baseZ[i] + zOff) * fit;

        const curY = pos[i * 3 + 1];
        const yFade = clamp01(curY / 0.07) * clamp01((0.78 - curY) / 0.14);
        const twinkle = 0.8 + 0.2 * Math.sin(time * 3.1 + p * 2.0);
        alpha[i] = yFade * twinkle * 0.88;
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.aAlpha.needsUpdate = true;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}

/* ---------- texture utilities ---------- */

/**
 * Boosts colour saturation and contrast of a GLB albedo texture once at load time, while
 * protecting bright neutral whites (like snow caps, the snowman & the cow's coat) from clipping.
 */
function saturateTexture(source: THREE.Texture, satBoost: number, contrast: number): THREE.CanvasTexture | null {
  const img = source.image as HTMLImageElement | ImageBitmap | HTMLCanvasElement | undefined;
  if (!img) return null;
  const w = "naturalWidth" in img ? img.naturalWidth || img.width : img.width;
  const h = "naturalHeight" in img ? img.naturalHeight || img.height : img.height;
  if (!w || !h) return null;

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i] / 255;
    let g = d[i + 1] / 255;
    let b = d[i + 2] / 255;

    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const sat = maxC > 0 ? (maxC - minC) / maxC : 0;

    const whiteGuard = Math.max(0, 1 - Math.max(0, luma - 0.85) * 4);
    const boost = 1 + (satBoost - 1) * (1 - sat * 0.28) * whiteGuard;
    r = luma + (r - luma) * boost;
    g = luma + (g - luma) * boost;
    b = luma + (b - luma) * boost;

    r = (r - 0.5) * contrast + 0.51;
    g = (g - 0.5) * contrast + 0.51;
    b = (b - 0.5) * contrast + 0.51;

    d[i] = Math.max(0, Math.min(255, Math.round(r * 255)));
    d[i + 1] = Math.max(0, Math.min(255, Math.round(g * 255)));
    d[i + 2] = Math.max(0, Math.min(255, Math.round(b * 255)));
  }
  ctx.putImageData(imgData, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = source.flipY;
  tex.wrapS = source.wrapS;
  tex.wrapT = source.wrapT;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** A small square texture of one colour whose opacity depends only on distance from the centre (r = 0..1). */
function radialTexture(alpha: (r: number) => number, rgb: [number, number, number]): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const r = Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2) / (size / 2);
      const i = (y * size + x) * 4;
      image.data[i] = rgb[0];
      image.data[i + 1] = rgb[1];
      image.data[i + 2] = rgb[2];
      image.data[i + 3] = r >= 1 ? 0 : Math.round(clamp01(alpha(r)) * 255);
    }
  }
  ctx.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
