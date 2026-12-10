import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { AR } from "./config";

/**
 * The scene that grows out of the card's edges.
 *
 * Two sparks start at the middle of the bottom edge and race round the border in opposite
 * directions. Whatever they pass pops up behind them: trees in the top corners, a string of lights
 * between them, friends down the sides, boba cups and presents along the bottom. When the sparks
 * meet at the top, Santa takes off and circles above the top edge. Nothing stands in the middle,
 * and everything on the reader's side is kept low, so the wish, the title and the logo stay readable.
 *
 * Laid out in "table" coordinates: the card lies flat, x runs to its right, z runs towards its
 * bottom edge (the reader), y is up off the paper, and the card's width is 1. The card therefore
 * spans x = -0.5..0.5 and z = -HZ..HZ. The layout is drawn for a card of AR.card.aspect; the real
 * card's proportions come from the tracker, and the layout is stretched front-to-back to fit it.
 */
export type ChristmasScene = {
  root: THREE.Group;
  /** how long the whole entrance takes; the engine runs `presence` from 0 to 1 over this */
  revealSeconds: number;
  /** `presence` runs 0..1: 0 folded away, 1 fully grown. `aspect` is the real card's height / width. */
  update(time: number, dt: number, presence: number, aspect: number): void;
  dispose(): void;
};

const HX = 0.5;
const HZ = AR.card.aspect / 2;

type Item = {
  /** name of the piece inside its model file */
  piece: string;
  x: number;
  z: number;
  /** how tall it stands, in card widths */
  height: number;
  /** turn about the vertical, radians: 0 faces the reader */
  turn?: number;
  /** lean, radians */
  lean?: number;
  /** raise it off the paper */
  lift?: number;
  /** rocks gently once it is up */
  lively?: boolean;
};

/* Where everything stands. Keep the bottom edge under about 0.12 tall and the middle empty. */
const ITEMS: Item[] = [
  /* top edge: tall things, they only ever hide the table behind the card */
  { piece: "tree", x: -0.44, z: -0.35, height: 0.34 },
  { piece: "tree", x: 0.45, z: -0.37, height: 0.39, turn: 2.1 },
  { piece: "lightString", x: -0.3, z: -0.37, height: 0.043, lift: 0.14 },
  { piece: "lightString", x: -0.1, z: -0.37, height: 0.043, lift: 0.14 },
  { piece: "lightString", x: 0.1, z: -0.37, height: 0.043, lift: 0.14 },
  { piece: "lightString", x: 0.3, z: -0.37, height: 0.043, lift: 0.14 },
  { piece: "giftBox4", x: -0.3, z: -0.39, height: 0.055, turn: 0.4 },
  { piece: "sack", x: 0.28, z: -0.4, height: 0.11, turn: -0.3 },
  /* left edge */
  { piece: "candyCane", x: -0.485, z: -0.15, height: 0.17, turn: 0.5, lean: 0.14 },
  { piece: "gingerbread", x: -0.475, z: 0, height: 0.14, turn: 0.75, lively: true },
  { piece: "elf", x: -0.47, z: 0.15, height: 0.145, turn: 0.6, lively: true },
  /* right edge */
  { piece: "tree", x: 0.48, z: -0.12, height: 0.26, turn: 4 },
  { piece: "snowman", x: 0.47, z: 0.09, height: 0.165, turn: -0.65, lively: true },
  { piece: "candyCane", x: 0.49, z: 0.235, height: 0.13, turn: -0.6, lean: -0.16 },
  /* bottom edge: the reader looks over these, so they stay small */
  { piece: "cup3", x: -0.42, z: 0.33, height: 0.145, turn: 0.3, lively: true },
  { piece: "giftBox1", x: -0.31, z: 0.365, height: 0.075, turn: 0.5 },
  { piece: "cup2", x: -0.21, z: 0.37, height: 0.11, turn: -0.2, lively: true },
  { piece: "giftBox5", x: -0.12, z: 0.39, height: 0.04, turn: -0.4 },
  { piece: "star", x: -0.02, z: 0.39, height: 0.06, lean: -0.3 },
  { piece: "giftBox3", x: 0.085, z: 0.385, height: 0.058, turn: 0.3 },
  { piece: "giftBag2", x: 0.18, z: 0.375, height: 0.08, turn: -0.3 },
  { piece: "giftBox2", x: 0.28, z: 0.365, height: 0.075, turn: -0.5 },
  { piece: "cup6", x: 0.39, z: 0.335, height: 0.145, turn: -0.3, lively: true },
];

/* the entrance, in seconds */
const SPARK_TRAVEL = 1.9;
const POP = 0.5;
const SANTA_AT = SPARK_TRAVEL + 0.1;
const REVEAL = SANTA_AT + 0.8;

/* Santa's circuit above the top edge */
const LAP = 9;
const FLIGHT = { x: 0.47, z: -0.44, depth: 0.1, height: 0.5 };

const SPARKS = 260;
const FLAKES = 60;

const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const easeOutBack = (t: number) => {
  const c = 2.2;
  const u = t - 1;
  return 1 + (c + 1) * u * u * u + c * u * u;
};

/** How far round the border a spot is from the middle of the bottom edge: 0 there, 1 at the middle of the top. */
function alongBorder(x: number, z: number): number {
  const dx = HX - Math.abs(x), dz = HZ - Math.abs(z);
  let d: number;
  if (dz <= dx && z > 0) d = Math.min(Math.abs(x), HX);
  else if (dx < dz) d = HX + (HZ - Math.max(-HZ, Math.min(HZ, z)));
  else d = HX + 2 * HZ + (HX - Math.min(Math.abs(x), HX));
  return d / (2 * HX + 2 * HZ);
}

/** The point on the border a fraction `s` of the way from bottom-middle to top-middle, going left (-1) or right (+1). */
function borderPoint(s: number, side: number, out: THREE.Vector3) {
  let d = s * (2 * HX + 2 * HZ);
  if (d < HX) return out.set(side * d, 0, HZ);
  d -= HX;
  if (d < 2 * HZ) return out.set(side * HX, 0, HZ - d);
  d -= 2 * HZ;
  return out.set(side * (HX - d), 0, -HZ);
}

export async function createChristmasScene(): Promise<ChristmasScene> {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const files = await Promise.all(AR.models.map((url) => loader.loadAsync(url)));
  const disposables: { dispose(): void }[] = [];

  /* every named piece of every model file, with its natural height */
  const pieces = new Map<string, { mesh: THREE.Mesh; height: number }>();
  for (const file of files) {
    file.scene.updateMatrixWorld(true);
    file.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const box = new THREE.Box3().setFromObject(o);
      pieces.set(o.name, { mesh: o, height: box.max.y - box.min.y });
      disposables.push(o.geometry, o.material as THREE.Material);
    });
  }
  const piece = (name: string) => {
    const found = pieces.get(name);
    if (!found) throw new Error(`Christmas scene: no piece called "${name}" in the model files`);
    return found;
  };

  const root = new THREE.Group();
  /* lay the table coordinates onto the card: up off the paper is the card's +z, the reader's side is its -y */
  const table = new THREE.Group();
  table.rotation.x = Math.PI / 2;
  root.add(table);

  table.add(new THREE.HemisphereLight("#ffffff", "#c9c2e6", 1.25));
  const sun = new THREE.DirectionalLight("#fff3e0", 1.7);
  sun.position.set(-0.4, 1.2, 0.9);
  table.add(sun);

  /* bulbs glow: the same paint as everything else, lit from within, breathing slowly */
  const base = piece("tree").mesh.material as THREE.MeshStandardMaterial;
  const glow = base.clone();
  glow.emissive.set("#ffffff");
  glow.emissiveMap = base.map;
  disposables.push(glow);

  /* one soft shadow shape, reused under everything that stands on the card */
  const shadowTexture = radialTexture((r) => 0.42 * (1 - r) * (1 - r), [40, 30, 70]);
  const shadowGeometry = new THREE.CircleGeometry(1, 20);
  const shadowMaterial = new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false });
  disposables.push(shadowTexture, shadowGeometry, shadowMaterial);

  /* ---------- everything that stands on the border ---------- */
  type Standing = { item: Item; pivot: THREE.Group; shadow: THREE.Mesh | null; at: number; phase: number; popped: boolean };
  const standing: Standing[] = ITEMS.map((item, i) => {
    const { mesh, height } = piece(item.piece);
    const k = item.height / height;
    const pivot = new THREE.Group();
    pivot.position.set(item.x, item.lift ?? 0, item.z);
    const turned = new THREE.Group();
    turned.rotation.set(0, item.turn ?? 0, item.lean ?? 0);
    turned.scale.setScalar(k);
    const body = mesh.clone();
    if (item.piece === "lightString") body.material = glow;
    turned.add(body);
    if (item.piece === "tree") {
      const lights = piece("treeLights").mesh.clone();
      lights.material = glow;
      turned.add(lights);
    }
    pivot.add(turned);
    table.add(pivot);

    let shadow: THREE.Mesh | null = null;
    if (!item.lift) {
      const size = new THREE.Box3().setFromObject(turned).getSize(new THREE.Vector3());
      shadow = new THREE.Mesh(shadowGeometry, shadowMaterial);
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.set(item.x, 0.002, item.z);
      shadow.scale.setScalar(Math.max(size.x, size.z) * 0.62);
      shadow.renderOrder = -1;
      table.add(shadow);
    }
    return { item, pivot, shadow, at: alongBorder(item.x, item.z) * SPARK_TRAVEL, phase: i * 1.7, popped: false };
  });

  /* ---------- Santa, his sleigh, a sack and two reindeer ---------- */
  const santa = new THREE.Group();
  santa.rotation.order = "YXZ";
  const crew = new THREE.Group();
  crew.scale.setScalar(0.074);
  const aboard = (name: string, x: number, y: number, z: number, scale = 1) => {
    const mesh = piece(name).mesh.clone();
    const seat = new THREE.Group();
    seat.position.set(x, y, z);
    seat.scale.setScalar(scale);
    seat.add(mesh);
    crew.add(seat);
    return seat;
  };
  aboard("sleigh", 0, 0, 0);
  aboard("santa", 0, 0.42, -0.15, 0.82);
  aboard("sack", 0, 0.5, -1.05, 0.75);
  const team = [aboard("reindeer", -0.55, 0.1, 2.5, 0.8), aboard("reindeer", 0.55, 0.1, 2.75, 0.8)];
  crew.position.set(0, -0.064, -0.069); /* fly about the middle of the whole team, not the sleigh's runners */
  santa.add(crew);
  table.add(santa);

  /* ---------- sparkles: points of added light, so a faded one is simply invisible ---------- */
  const dot = radialTexture((r) => (1 - r) * (1 - r), [255, 255, 255]);
  const sparkPos = new Float32Array(SPARKS * 3);
  const sparkCol = new Float32Array(SPARKS * 3);
  const sparkVel = new Float32Array(SPARKS * 3);
  const sparkLife = new Float32Array(SPARKS);
  const sparkSpan = new Float32Array(SPARKS).fill(1);
  const sparkTint = new Float32Array(SPARKS * 3);
  const sparkGeometry = new THREE.BufferGeometry();
  sparkGeometry.setAttribute("position", new THREE.BufferAttribute(sparkPos, 3));
  sparkGeometry.setAttribute("color", new THREE.BufferAttribute(sparkCol, 3));
  /* Light added on top of the camera picture. The canvas is see-through, so the usual additive blend
     would also thicken its alpha and leave dark specks: add colour only, and leave alpha alone. */
  const sparkMaterial = new THREE.PointsMaterial({
    map: dot, vertexColors: true, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
  const sparks = new THREE.Points(sparkGeometry, sparkMaterial);
  sparks.frustumCulled = false;
  table.add(sparks);
  disposables.push(dot, sparkGeometry, sparkMaterial);
  const TINTS = [[1, 0.84, 0.36], [1, 0.96, 0.8], [1, 0.55, 0.78]]; /* gold, warm white, Milka Boo pink */
  let nextSpark = 0;
  const emit = (x: number, y: number, z: number, spread: number, rise: number, span: number) => {
    const i = nextSpark;
    nextSpark = (nextSpark + 1) % SPARKS;
    sparkPos[i * 3] = x; sparkPos[i * 3 + 1] = y; sparkPos[i * 3 + 2] = z;
    sparkVel[i * 3] = (Math.random() - 0.5) * spread;
    sparkVel[i * 3 + 1] = rise * (0.4 + Math.random() * 0.8);
    sparkVel[i * 3 + 2] = (Math.random() - 0.5) * spread;
    sparkLife[i] = 1;
    sparkSpan[i] = span * (0.6 + Math.random() * 0.8);
    sparkTint.set(TINTS[(Math.random() * TINTS.length) | 0], i * 3);
  };

  /* ---------- a little snow, over the border only ---------- */
  const flakePos = new Float32Array(FLAKES * 3);
  const flakeSpeed = new Float32Array(FLAKES);
  const placeFlake = (i: number, y: number) => {
    /* anywhere over the card except the middle, where the writing is */
    let x = 0, z = 0;
    do {
      x = (Math.random() - 0.5) * 1.16;
      z = (Math.random() - 0.5) * (2 * HZ + 0.16);
    } while (Math.abs(x) < 0.37 && Math.abs(z) < 0.2);
    flakePos.set([x, y, z], i * 3);
    flakeSpeed[i] = 0.035 + Math.random() * 0.04;
  };
  for (let i = 0; i < FLAKES; i++) placeFlake(i, Math.random() * 0.4);
  const flakeGeometry = new THREE.BufferGeometry();
  flakeGeometry.setAttribute("position", new THREE.BufferAttribute(flakePos, 3));
  const flakeMaterial = new THREE.PointsMaterial({ map: dot, color: "#ffffff", transparent: true, depthWrite: false });
  const flakes = new THREE.Points(flakeGeometry, flakeMaterial);
  flakes.frustumCulled = false;
  table.add(flakes);
  disposables.push(flakeGeometry, flakeMaterial);

  const head = new THREE.Vector3();
  const worldScale = new THREE.Vector3();
  let sparkDebt = 0;
  let twinkleDebt = 0;
  let trailDebt = 0;

  /* how much deeper or shallower the real card is than the one the layout was drawn for */
  let fit = 1;

  function update(time: number, dt: number, presence: number, aspect: number) {
    fit = aspect / AR.card.aspect;
    root.visible = presence > 0.001;
    if (!root.visible) {
      for (const s of standing) s.popped = false;
      return;
    }
    const t = presence * REVEAL; /* seconds into the entrance; runs backwards when the card is lost */

    /* points are sized in the camera's units, so they need the card's current size */
    root.getWorldScale(worldScale);
    sparkMaterial.size = 0.04 * worldScale.x;
    flakeMaterial.size = 0.012 * worldScale.x;

    /* the two sparks racing round the border */
    if (t < SPARK_TRAVEL) {
      sparkDebt += dt * 170;
      while (sparkDebt >= 1) {
        sparkDebt--;
        borderPoint(clamp01(t / SPARK_TRAVEL), Math.random() < 0.5 ? -1 : 1, head);
        emit(head.x, 0.01, head.z * fit, 0.1, 0.12, 0.7);
      }
    }

    /* each thing pops up as the spark reaches it */
    for (const s of standing) {
      const grown = clamp01((t - s.at) / POP);
      const k = grown <= 0 ? 0.0001 : easeOutBack(grown);
      s.pivot.scale.set(k, k, k);
      s.pivot.rotation.y = (1 - grown) * -1.4;
      /* and slides in from just outside the card */
      const out = 1 + (1 - Math.min(1, k)) * 0.22;
      s.pivot.position.x = s.item.x * out;
      s.pivot.position.z = s.item.z * fit * out;
      if (s.item.lively && grown >= 1) {
        /* a slow rock from foot to foot */
        s.pivot.rotation.z = Math.sin(time * 2.3 + s.phase) * 0.07;
        s.pivot.position.y = Math.abs(Math.sin(time * 2.3 + s.phase)) * 0.006;
      } else {
        s.pivot.rotation.z = 0;
        s.pivot.position.y = s.item.lift ?? 0;
      }
      if (s.shadow) {
        s.shadow.visible = grown > 0;
        s.shadow.position.z = s.item.z * fit;
      }
      if (grown > 0 && !s.popped) {
        s.popped = true;
        for (let i = 0; i < 7; i++) emit(s.item.x, (s.item.lift ?? 0) + s.item.height * 0.3, s.item.z * fit, 0.22, 0.2, 0.6);
      }
      if (grown <= 0) s.popped = false;
    }
    shadowMaterial.opacity = clamp01(presence * 3);
    glow.emissiveIntensity = t < SPARK_TRAVEL ? 0.25 : 0.75 + 0.45 * Math.sin(time * 3.1);

    /* Santa: along the top edge towards the right, then back round behind it */
    const a = (time / LAP) * Math.PI * 2;
    const vx = Math.sin(a) * FLIGHT.x, vz = Math.cos(a) * FLIGHT.depth;
    const up = clamp01((t - SANTA_AT) / 0.7);
    santa.position.set(-Math.cos(a) * FLIGHT.x, (FLIGHT.height + Math.sin(a * 2) * 0.025) * (0.55 + 0.45 * up), FLIGHT.z * fit + Math.sin(a) * FLIGHT.depth);
    santa.rotation.set(-Math.cos(a * 2) * 0.12, Math.atan2(vx, vz), -Math.cos(a) * 0.3);
    santa.scale.setScalar(up <= 0 ? 0.0001 : easeOutBack(up));
    team.forEach((deer, i) => {
      /* the reindeer gallop: each rocks and bounds a beat apart */
      deer.rotation.x = Math.sin(time * 9 + i * 1.6) * 0.16;
      deer.position.y = 0.1 + Math.abs(Math.sin(time * 9 + i * 1.6)) * 0.22;
    });
    if (up > 0.5) {
      trailDebt += dt * 26;
      while (trailDebt >= 1) {
        trailDebt--;
        const yaw = santa.rotation.y;
        emit(santa.position.x - Math.sin(yaw) * 0.13, santa.position.y, santa.position.z - Math.cos(yaw) * 0.13, 0.05, -0.03, 1.1);
      }
    }

    /* once everything is up, the border keeps twinkling quietly */
    if (t >= SPARK_TRAVEL) {
      twinkleDebt += dt * 9;
      while (twinkleDebt >= 1) {
        twinkleDebt--;
        borderPoint(Math.random(), Math.random() < 0.5 ? -1 : 1, head);
        emit(head.x + (Math.random() - 0.5) * 0.05, Math.random() * 0.08, head.z * fit + (Math.random() - 0.5) * 0.05, 0.02, 0.05, 1.2);
      }
    }

    for (let i = 0; i < SPARKS; i++) {
      if (sparkLife[i] <= 0) continue;
      sparkLife[i] = Math.max(0, sparkLife[i] - dt / sparkSpan[i]);
      sparkPos[i * 3] += sparkVel[i * 3] * dt;
      sparkPos[i * 3 + 1] += sparkVel[i * 3 + 1] * dt;
      sparkPos[i * 3 + 2] += sparkVel[i * 3 + 2] * dt;
      /* fade in fast, out slowly, with a flicker */
      const life = sparkLife[i];
      const shine = Math.min(1, (1 - life) * 8) * life * (0.75 + 0.25 * Math.sin(time * 30 + i));
      sparkCol[i * 3] = sparkTint[i * 3] * shine;
      sparkCol[i * 3 + 1] = sparkTint[i * 3 + 1] * shine;
      sparkCol[i * 3 + 2] = sparkTint[i * 3 + 2] * shine;
    }
    sparkGeometry.attributes.position.needsUpdate = true;
    sparkGeometry.attributes.color.needsUpdate = true;

    flakeMaterial.opacity = 0.9 * clamp01((t - SPARK_TRAVEL) / 0.8);
    for (let i = 0; i < FLAKES; i++) {
      flakePos[i * 3 + 1] -= flakeSpeed[i] * dt;
      flakePos[i * 3] += Math.sin(time * 0.8 + i) * 0.004 * dt;
      if (flakePos[i * 3 + 1] < 0) placeFlake(i, 0.4);
    }
    flakeGeometry.attributes.position.needsUpdate = true;
  }

  return {
    root,
    revealSeconds: REVEAL,
    update,
    dispose() {
      for (const d of new Set(disposables)) d.dispose();
    },
  };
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
