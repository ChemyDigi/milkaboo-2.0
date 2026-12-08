import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { AR } from "./config";

/**
 * The scene that stands on the card: a snowy clearing, a ring of pine trees, a few presents,
 * falling snow, and Santa's sleigh circling overhead.
 *
 * Built in its own units: the card is the ground (y = 0, y up), the marker sits at the origin,
 * the clearing has radius 1, and +Z is the side facing the visitor. The engine scales and places `root`.
 */
export type ChristmasScene = {
  root: THREE.Group;
  /** `presence` runs 0..1: 0 folded away, 1 fully grown. */
  update(time: number, dt: number, presence: number): void;
  dispose(): void;
};

/* x, z, height. Tall ones at the back, small ones in front, so nothing hides Santa or the logo. */
const TREES: [number, number, number][] = [
  [0.02, -0.74, 0.92],
  [-0.56, -0.5, 0.74],
  [0.58, -0.46, 0.68],
  [-0.3, -0.42, 0.5],
  [-0.84, 0.06, 0.52],
  [0.82, 0.12, 0.56],
  [-0.52, 0.6, 0.36],
  [0.56, 0.58, 0.32],
];

/* x, z, size, turn, colour */
const GIFTS: [number, number, number, number, string][] = [
  [-0.2, 0.62, 0.13, 0.4, "#ff7cbe"],
  [0.16, 0.72, 0.1, -0.3, "#b99be0"],
  [0.3, -0.52, 0.12, 0.8, "#d9272e"],
];

const SNOWFLAKES = 150;
const SNOW_TOP = 1.7;
const TRAIL = 28;

const easeOutBack = (t: number) => {
  const c = 1.9;
  const u = t - 1;
  return 1 + (c + 1) * u * u * u + c * u * u;
};
const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);

export async function createChristmasScene(): Promise<ChristmasScene> {
  const loader = new GLTFLoader();
  const [tree, sleigh, gift] = await Promise.all([
    loader.loadAsync(AR.models.tree),
    loader.loadAsync(AR.models.sleigh),
    loader.loadAsync(AR.models.gift),
  ]);

  const root = new THREE.Group();
  const disposables: { dispose(): void }[] = [];

  root.add(new THREE.HemisphereLight("#ffffff", "#b9b4dc", 1.15));
  const sun = new THREE.DirectionalLight("#fff1dc", 1.9);
  sun.position.set(0.5, 1.2, 0.8);
  root.add(sun);

  /* ---------- snow on the ground: soft-edged, with a clear patch so the marker shows through ---------- */
  const hole = (1 / AR.sceneRadius) * 1.15;
  const snowTexture = radialTexture((r) => {
    const inner = clamp01((r - hole) / (hole * 0.9));
    const outer = clamp01((1 - r) / 0.2);
    return 0.94 * inner * inner * outer;
  }, "#ffffff");
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(1, 48),
    new THREE.MeshBasicMaterial({ map: snowTexture, transparent: true, depthWrite: false }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.renderOrder = -2;
  root.add(ground);
  disposables.push(snowTexture, ground.geometry, ground.material);

  /* one soft shadow shape, reused under everything that stands on the snow */
  const shadowTexture = radialTexture((r) => 0.34 * (1 - r) * (1 - r), "#3a3355");
  const shadowGeometry = new THREE.CircleGeometry(1, 20);
  const shadowMaterial = new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false });
  disposables.push(shadowTexture, shadowGeometry, shadowMaterial);
  const shadow = (x: number, z: number, radius: number) => {
    const m = new THREE.Mesh(shadowGeometry, shadowMaterial);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.004, z);
    m.scale.setScalar(radius);
    m.renderOrder = -1;
    return m;
  };

  /* ---------- trees and presents: each grows out of the snow in turn ---------- */
  const growing: { object: THREE.Object3D; size: number; delay: number }[] = [];
  TREES.forEach(([x, z, height], i) => {
    const holder = new THREE.Group();
    holder.position.set(x, 0, z);
    const model = tree.scene.clone();
    model.rotation.y = i * 1.7;
    holder.add(model);
    root.add(holder, shadow(x, z, height * 0.42));
    growing.push({ object: holder, size: height, delay: 0.1 + i * 0.07 });
  });
  GIFTS.forEach(([x, z, size, turn, colour], i) => {
    const holder = new THREE.Group();
    holder.position.set(x, 0, z);
    holder.rotation.y = turn;
    const model = gift.scene.clone();
    model.traverse((o) => {
      if (o instanceof THREE.Mesh && o.name === "GiftBox") {
        const tinted = (o.material as THREE.MeshStandardMaterial).clone();
        tinted.color.set(colour);
        o.material = tinted;
        disposables.push(tinted);
      }
    });
    holder.add(model);
    root.add(holder, shadow(x, z, size * 0.9));
    growing.push({ object: holder, size, delay: 0.45 + i * 0.08 });
  });

  /* ---------- Santa ---------- */
  const santa = new THREE.Group();
  santa.rotation.order = "YXZ";
  const sleighModel = sleigh.scene;
  sleighModel.position.set(0, -0.45, -0.15); /* centre the model on its own middle so it banks about itself */
  santa.add(sleighModel);
  root.add(santa);
  const santaShadow = shadow(0, 0, 0.2);
  root.add(santaShadow);

  /* sparkles left behind the sleigh: additive, so a faded one is simply invisible */
  const trailPositions = new Float32Array(TRAIL * 3);
  const trailColors = new Float32Array(TRAIL * 3);
  const trailGeometry = new THREE.BufferGeometry();
  trailGeometry.setAttribute("position", new THREE.BufferAttribute(trailPositions, 3));
  trailGeometry.setAttribute("color", new THREE.BufferAttribute(trailColors, 3));
  const dotTexture = radialTexture((r) => (1 - r) * (1 - r), "#ffffff");
  const trailMaterial = new THREE.PointsMaterial({
    size: 0.09, map: dotTexture, vertexColors: true, transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const trail = new THREE.Points(trailGeometry, trailMaterial);
  trail.frustumCulled = false;
  root.add(trail);
  const trailAge = new Float32Array(TRAIL).fill(9);
  let trailNext = 0;
  let trailClock = 0;
  disposables.push(trailGeometry, trailMaterial, dotTexture);

  /* ---------- falling snow ---------- */
  const flakes = new Float32Array(SNOWFLAKES * 3);
  const flakeSpeed = new Float32Array(SNOWFLAKES);
  const flakeSway = new Float32Array(SNOWFLAKES);
  for (let i = 0; i < SNOWFLAKES; i++) {
    const r = Math.sqrt(Math.random()) * 1.05, a = Math.random() * Math.PI * 2;
    flakes.set([Math.cos(a) * r, Math.random() * SNOW_TOP, Math.sin(a) * r], i * 3);
    flakeSpeed[i] = 0.16 + Math.random() * 0.16;
    flakeSway[i] = Math.random() * Math.PI * 2;
  }
  const snowGeometry = new THREE.BufferGeometry();
  snowGeometry.setAttribute("position", new THREE.BufferAttribute(flakes, 3));
  const snowMaterial = new THREE.PointsMaterial({
    size: 0.035, map: dotTexture, color: "#ffffff", transparent: true, opacity: 0.95, depthWrite: false,
  });
  const snow = new THREE.Points(snowGeometry, snowMaterial);
  snow.frustumCulled = false;
  root.add(snow);
  disposables.push(snowGeometry, snowMaterial);

  for (const gltf of [tree, sleigh, gift]) {
    gltf.scene.traverse((o) => {
      if (o instanceof THREE.Mesh) disposables.push(o.geometry, o.material);
    });
  }

  const ORBIT = 0.66;
  const LAP = 7.5; /* seconds per circuit */
  const prev = new THREE.Vector3();

  function update(time: number, dt: number, presence: number) {
    root.visible = presence > 0.001;
    if (!root.visible) return;

    /* everything on the ground pops up, one after another */
    const lead = presence * 1.6;
    for (const g of growing) {
      const t = clamp01((lead - g.delay) / 0.55);
      g.object.scale.setScalar(Math.max(0.0001, g.size * easeOutBack(t)));
    }
    (ground.material as THREE.MeshBasicMaterial).opacity = clamp01(presence * 2);
    shadowMaterial.opacity = clamp01(presence * 1.5 - 0.4);
    snowMaterial.opacity = 0.95 * clamp01(presence * 2 - 0.6);

    /* Santa: a banked circle above the treetops, rising and dipping as he goes */
    const a = (time / LAP) * Math.PI * 2;
    const y = 1.12 + Math.sin(a * 2 + 0.6) * 0.09;
    prev.copy(santa.position);
    santa.position.set(Math.cos(a) * ORBIT, y, -Math.sin(a) * ORBIT);
    santa.rotation.set(-Math.cos(a * 2 + 0.6) * 0.16, a + Math.PI, -0.3);
    santa.scale.setScalar(Math.max(0.0001, 0.3 * easeOutBack(clamp01((lead - 0.75) / 0.6))));
    santaShadow.position.set(santa.position.x, 0.006, santa.position.z);
    santaShadow.scale.setScalar(0.22 * santa.scale.x / 0.3);

    /* drop a sparkle behind the sleigh every so often, and let the old ones fade and sink */
    trailClock += dt;
    if (trailClock > 0.05 && presence > 0.8) {
      trailClock = 0;
      const back = 0.24;
      trailPositions[trailNext * 3] = santa.position.x - Math.sin(santa.rotation.y) * back + (Math.random() - 0.5) * 0.05;
      trailPositions[trailNext * 3 + 1] = y + (Math.random() - 0.5) * 0.05;
      trailPositions[trailNext * 3 + 2] = santa.position.z - Math.cos(santa.rotation.y) * back + (Math.random() - 0.5) * 0.05;
      trailAge[trailNext] = 0;
      trailNext = (trailNext + 1) % TRAIL;
    }
    for (let i = 0; i < TRAIL; i++) {
      trailAge[i] += dt;
      const life = Math.max(0, 1 - trailAge[i] / 1.3);
      trailPositions[i * 3 + 1] -= dt * 0.06;
      trailColors[i * 3] = life;
      trailColors[i * 3 + 1] = life * 0.82;
      trailColors[i * 3 + 2] = life * 0.35;
    }
    trailGeometry.attributes.position.needsUpdate = true;
    trailGeometry.attributes.color.needsUpdate = true;

    for (let i = 0; i < SNOWFLAKES; i++) {
      let fy = flakes[i * 3 + 1] - flakeSpeed[i] * dt;
      if (fy < 0) fy += SNOW_TOP;
      flakes[i * 3 + 1] = fy;
      flakes[i * 3] += Math.sin(time * 0.9 + flakeSway[i]) * 0.02 * dt;
    }
    snowGeometry.attributes.position.needsUpdate = true;
  }

  return {
    root,
    update,
    dispose() {
      for (const d of new Set(disposables)) d.dispose();
    },
  };
}

/** A small square texture whose opacity depends only on distance from the centre (r = 0..1). */
function radialTexture(alpha: (r: number) => number, colour: string): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const rgb = new THREE.Color(colour).getHex();
  const image = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const r = Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2) / (size / 2);
      const i = (y * size + x) * 4;
      image.data[i] = rgb >> 16;
      image.data[i + 1] = (rgb >> 8) & 255;
      image.data[i + 2] = rgb & 255;
      image.data[i + 3] = r >= 1 ? 0 : Math.round(clamp01(alpha(r)) * 255);
    }
  }
  ctx.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
