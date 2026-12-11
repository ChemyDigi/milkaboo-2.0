import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { AR } from "./config";
import type { CardLightSample } from "./cardTracker";

/**
 * The 3D Christmas diorama growing seamlessly out of the card's edges:
 * - Colour-saturated, satin/gloss PBR models grounded by real directional shadows + soft AO
 * - Multi-coloured animated fairy lights, glowing halos, tree star glints, and warm light spill onto the card
 * - Room-adaptive festive lighting rig (responds gently to the card's ambient white balance)
 * - Rich swirling 3D snowfall around the card and trees, gently thinned over the written message
 * - Racing entrance sparks + Santa & reindeer circling above the top edge
 *
 * Laid out in "table" coordinates: card lies flat, x right (-0.5..0.5), z towards reader (-HZ..HZ), y up.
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

type Item = {
  piece: string;
  x: number;
  z: number;
  height: number;
  turn?: number;
  lean?: number;
  lift?: number;
  lively?: boolean;
  /** optional coloured light spill pooled onto the card around this item */
  spillColor?: string;
  spillSize?: number;
};

/* Where everything stands. Keep the bottom edge low and the middle completely open for the wish. */
const ITEMS: Item[] = [
  /* top edge: tall things behind the card */
  { piece: "tree", x: -0.44, z: -0.35, height: 0.34, spillColor: "#ffb84d", spillSize: 0.32 },
  { piece: "tree", x: 0.45, z: -0.37, height: 0.39, turn: 2.1, spillColor: "#ff66aa", spillSize: 0.36 },
  { piece: "lightString", x: -0.3, z: -0.37, height: 0.043, lift: 0.14 },
  { piece: "lightString", x: -0.1, z: -0.37, height: 0.043, lift: 0.14 },
  { piece: "lightString", x: 0.1, z: -0.37, height: 0.043, lift: 0.14 },
  { piece: "lightString", x: 0.3, z: -0.37, height: 0.043, lift: 0.14 },
  { piece: "giftBox4", x: -0.3, z: -0.39, height: 0.055, turn: 0.4, spillColor: "#ff4778", spillSize: 0.16 },
  { piece: "sack", x: 0.28, z: -0.4, height: 0.11, turn: -0.3, spillColor: "#ff526b", spillSize: 0.2 },
  /* left edge */
  { piece: "candyCane", x: -0.485, z: -0.15, height: 0.17, turn: 0.5, lean: 0.14, spillColor: "#ff5c8a", spillSize: 0.18 },
  { piece: "gingerbread", x: -0.475, z: 0, height: 0.14, turn: 0.75, lively: true, spillColor: "#ffaa44", spillSize: 0.16 },
  { piece: "elf", x: -0.47, z: 0.15, height: 0.145, turn: 0.6, spillColor: "#42eb9f", spillSize: 0.18 },
  /* right edge */
  { piece: "tree", x: 0.48, z: -0.12, height: 0.26, turn: 4, spillColor: "#ffd257", spillSize: 0.26 },
  { piece: "snowman", x: 0.47, z: 0.09, height: 0.165, turn: -0.65, lively: true, spillColor: "#78e0ff", spillSize: 0.2 },
  { piece: "candyCane", x: 0.49, z: 0.235, height: 0.13, turn: -0.6, lean: -0.16, spillColor: "#ff5c8a", spillSize: 0.15 },
  /* bottom edge: low so the reader looks comfortably over them */
  { piece: "cup3", x: -0.42, z: 0.33, height: 0.145, turn: 0.3, lively: true, spillColor: "#ffae52", spillSize: 0.2 },
  { piece: "giftBox1", x: -0.31, z: 0.365, height: 0.075, turn: 0.5, spillColor: "#ff4f79", spillSize: 0.16 },
  { piece: "cup2", x: -0.21, z: 0.37, height: 0.11, turn: -0.2, lively: true, spillColor: "#d975ff", spillSize: 0.18 },
  { piece: "giftBox5", x: -0.12, z: 0.39, height: 0.04, turn: -0.4 },
  { piece: "star", x: -0.02, z: 0.39, height: 0.06, lean: -0.3, spillColor: "#ffe055", spillSize: 0.2 },
  { piece: "giftBox3", x: 0.085, z: 0.385, height: 0.058, turn: 0.3, spillColor: "#4de8a4", spillSize: 0.14 },
  { piece: "giftBag2", x: 0.18, z: 0.375, height: 0.08, turn: -0.3, spillColor: "#4de8a4", spillSize: 0.16 },
  { piece: "giftBox2", x: 0.28, z: 0.365, height: 0.075, turn: -0.5, spillColor: "#ff4778", spillSize: 0.17 },
  { piece: "cup6", x: 0.39, z: 0.335, height: 0.145, turn: -0.3, lively: true, spillColor: "#ff6ea8", spillSize: 0.22 },
];

/* the entrance, in seconds */
const SPARK_TRAVEL = 1.8;
const POP = 0.48;
const SANTA_AT = SPARK_TRAVEL + 0.1;
const REVEAL = SANTA_AT + 0.75;

/* Santa's circuit above the top edge */
const LAP = 9;
const FLIGHT = { x: 0.47, z: -0.44, depth: 0.1, height: 0.5 };

const SPARKS = 300;
const SNOW_COUNT = 260;

const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const easeOutBack = (t: number) => {
  const c = 2.1;
  const u = t - 1;
  return 1 + (c + 1) * u * u * u + c * u * u;
};

function alongBorder(x: number, z: number): number {
  const dx = HX - Math.abs(x), dz = HZ - Math.abs(z);
  let d: number;
  if (dz <= dx && z > 0) d = Math.min(Math.abs(x), HX);
  else if (dx < dz) d = HX + (HZ - Math.max(-HZ, Math.min(HZ, z)));
  else d = HX + 2 * HZ + (HX - Math.min(Math.abs(x), HX));
  return d / (2 * HX + 2 * HZ);
}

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
    file.scene.updateMatrixWorld(true);
    file.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const mat = o.material as THREE.MeshStandardMaterial;
      if (mat && !upgradedMats.has(mat)) {
        upgradedMats.add(mat);
        if (mat.map) {
          const vibrantMap = saturateTexture(mat.map, isBoba ? 1.38 : 1.46, isBoba ? 1.09 : 1.12);
          if (vibrantMap) {
            mat.map.dispose();
            mat.map = vibrantMap;
            disposables.push(vibrantMap);
          }
        }
        /* richer satin holiday paint & glossy boba cup finish */
        mat.roughness = isBoba ? 0.30 : 0.50;
        mat.metalness = isBoba ? 0.05 : 0.07;
        mat.envMapIntensity = isBoba ? 1.35 : 1.15;
        mat.needsUpdate = true;
      }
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

  /* ---------- Santa and the elf, waving: they stand still, only their skeletons move ---------- */
  const mixers: THREE.AnimationMixer[] = [];
  const actor = (file: { scene: THREE.Group; animations: THREE.AnimationClip[] }, startAt: number) => {
    /* wear the same paint as every other piece of the pack, so they match the rest of the scene */
    const paint = piece("tree").mesh.material as THREE.Material;
    file.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const own = o.material as THREE.MeshStandardMaterial;
      own.map?.dispose();
      own.dispose();
      o.material = paint;
      o.castShadow = true;
      o.receiveShadow = true;
      /* a waving arm reaches outside the box the still pose was measured in */
      o.frustumCulled = false;
      disposables.push(o.geometry);
    });
    const clip = file.animations[0];
    if (clip) {
      const mixer = new THREE.AnimationMixer(file.scene);
      const action = mixer.clipAction(clip);
      action.play();
      /* start part-way through, so the two of them are not waving in step */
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

  /* ---------- festive multi-coloured lighting rig ---------- */
  const hemi = new THREE.HemisphereLight("#fff7fc", "#906cd4", 1.2);
  table.add(hemi);

  const keyLight = new THREE.DirectionalLight("#fff1d4", 1.9);
  keyLight.position.set(-0.45, 1.35, 0.85);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(512, 512);
  keyLight.shadow.camera.near = 0.1;
  keyLight.shadow.camera.far = 3.6;
  keyLight.shadow.camera.left = -0.82;
  keyLight.shadow.camera.right = 0.82;
  keyLight.shadow.camera.top = 0.82;
  keyLight.shadow.camera.bottom = -0.82;
  keyLight.shadow.bias = -0.0008;
  keyLight.shadow.normalBias = 0.015;
  keyLight.shadow.radius = 3.5;
  table.add(keyLight);

  /* colourful rim & winter fill lights so silhouettes pop vividly */
  const pinkRim = new THREE.DirectionalLight("#ff79c6", 0.95);
  pinkRim.position.set(-0.9, 0.65, -0.8);
  table.add(pinkRim);

  const winterRim = new THREE.DirectionalLight("#7ce8ff", 0.6);
  winterRim.position.set(0.95, 0.7, -0.55);
  table.add(winterRim);

  /* 4 animated festive point lights bathing the border models in warm & colourful glow */
  const warmTopLight = new THREE.PointLight("#ffc44d", 0.95, 1.45, 1.6);
  warmTopLight.position.set(0, 0.28, -0.35);
  table.add(warmTopLight);

  const berryLeftLight = new THREE.PointLight("#ff4d8d", 0.7, 1.25, 1.6);
  berryLeftLight.position.set(-0.52, 0.22, 0.02);
  table.add(berryLeftLight);

  const goldRightLight = new THREE.PointLight("#ffd65c", 0.75, 1.25, 1.6);
  goldRightLight.position.set(0.52, 0.24, -0.05);
  table.add(goldRightLight);

  const frontBobaLight = new THREE.PointLight("#ff9ed2", 0.65, 1.3, 1.6);
  frontBobaLight.position.set(0, 0.18, 0.48);
  table.add(frontBobaLight);

  /* ---------- emissive materials for lights & stars ---------- */
  const baseMat = piece("tree").mesh.material as THREE.MeshStandardMaterial;
  const bulbGlow = baseMat.clone();
  bulbGlow.emissive.set("#fff4d6");
  bulbGlow.emissiveMap = baseMat.map;
  bulbGlow.emissiveIntensity = 1.6;
  bulbGlow.roughness = 0.25;
  disposables.push(bulbGlow);

  const starGlow = baseMat.clone();
  starGlow.emissive.set("#ffd447");
  starGlow.emissiveMap = baseMat.map;
  starGlow.emissiveIntensity = 0.85;
  starGlow.roughness = 0.22;
  starGlow.metalness = 0.25;
  disposables.push(starGlow);

  /* ---------- seamless card grounding: real shadow catcher + soft AO + coloured light spills ---------- */
  const shadowCatcherGeo = new THREE.PlaneGeometry(0.98, 2 * HZ - 0.01);
  const shadowCatcherMat = new THREE.ShadowMaterial({ color: "#211235", opacity: 0.30, transparent: true });
  const shadowCatcher = new THREE.Mesh(shadowCatcherGeo, shadowCatcherMat);
  shadowCatcher.rotation.x = -Math.PI / 2;
  shadowCatcher.position.y = 0.001;
  shadowCatcher.receiveShadow = true;
  shadowCatcher.renderOrder = -3;
  table.add(shadowCatcher);
  disposables.push(shadowCatcherGeo, shadowCatcherMat);

  /* deeper, softer ambient-occlusion contact shadow disc under each standing piece */
  const aoTexture = radialTexture((r) => 0.62 * Math.pow(1 - r, 2.2), [26, 16, 48]);
  const aoGeometry = new THREE.CircleGeometry(1, 24);
  const aoMaterial = new THREE.MeshBasicMaterial({ map: aoTexture, transparent: true, depthWrite: false });
  disposables.push(aoTexture, aoGeometry, aoMaterial);

  /* soft additive light-spill texture pooling coloured light onto the real white paper border */
  const spillTexture = radialTexture((r) => 0.34 * Math.pow(1 - r, 2.4), [255, 255, 255]);
  const spillGeometry = new THREE.CircleGeometry(1, 20);
  disposables.push(spillTexture, spillGeometry);

  /* soft snowy corner mist under the trees & snowman to blend their bases seamlessly into the card */
  const snowBaseTex = radialTexture((r) => 0.45 * Math.pow(1 - r, 1.9), [245, 249, 255]);
  const snowBaseMat = new THREE.MeshBasicMaterial({ map: snowBaseTex, transparent: true, depthWrite: false });
  disposables.push(snowBaseTex, snowBaseMat);

  /* ---------- everything that stands on the border ---------- */
  type Standing = {
    item: Item;
    pivot: THREE.Group;
    shadow: THREE.Mesh | null;
    spill: THREE.Mesh | null;
    spillMat: THREE.MeshBasicMaterial | null;
    snowBase: THREE.Mesh | null;
    at: number;
    phase: number;
    popped: boolean;
  };

  const standing: Standing[] = ITEMS.map((item, i) => {
    const { mesh, height } = piece(item.piece);
    const k = item.height / height;
    const pivot = new THREE.Group();
    pivot.position.set(item.x, item.lift ?? 0, item.z);
    const turned = new THREE.Group();
    turned.rotation.set(0, item.turn ?? 0, item.lean ?? 0);
    turned.scale.setScalar(k);

    if (actors[item.piece]) {
      /* the animated version stands in for the still one, at the same size */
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
    }
    pivot.add(turned);
    table.add(pivot);

    let shadow: THREE.Mesh | null = null;
    let snowBase: THREE.Mesh | null = null;
    if (!item.lift) {
      const size = new THREE.Box3().setFromObject(turned).getSize(new THREE.Vector3());
      const radius = Math.max(size.x, size.z) * 0.72;
      shadow = new THREE.Mesh(aoGeometry, aoMaterial);
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.set(item.x, 0.0018, item.z);
      shadow.scale.setScalar(radius);
      shadow.renderOrder = -2;
      table.add(shadow);

      if (item.piece === "tree" || item.piece === "snowman") {
        snowBase = new THREE.Mesh(aoGeometry, snowBaseMat);
        snowBase.rotation.x = -Math.PI / 2;
        snowBase.position.set(item.x, 0.0022, item.z);
        snowBase.scale.setScalar(radius * 1.18);
        snowBase.renderOrder = -1;
        table.add(snowBase);
      }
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
      spill.position.set(item.x, 0.0028, item.z);
      spill.scale.setScalar(item.spillSize);
      spill.renderOrder = 0;
      table.add(spill);
    }

    return {
      item,
      pivot,
      shadow,
      spill,
      spillMat,
      snowBase,
      at: alongBorder(item.x, item.z) * SPARK_TRAVEL,
      phase: i * 1.7,
      popped: false,
    };
  });

  /* ---------- 4 corner anchor markers (shimmer briefly on lock-in to reveal the imagined card space) ---------- */
  const cornerAnchors = createCornerAnchorMarkers();
  table.add(cornerAnchors.group);
  disposables.push(cornerAnchors);

  /* ---------- glowing 3D multi-coloured fairy-light halos & tree star glints ---------- */
  const fairyLights = createFairyLights();
  table.add(fairyLights.points);
  disposables.push(fairyLights);

  /* ---------- Santa, his sleigh, a sack and two reindeer ---------- */
  const santa = new THREE.Group();
  santa.rotation.order = "YXZ";
  const crew = new THREE.Group();
  crew.scale.setScalar(0.078);
  const aboard = (name: string, x: number, y: number, z: number, scale = 1) => {
    const mesh = actors[name] ?? piece(name).mesh.clone();
    mesh.castShadow = true;
    mesh.receiveShadow = true;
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
  crew.position.set(0, -0.064, -0.069);
  santa.add(crew);
  table.add(santa);

  /* ---------- colourful sparkles: clean AdditiveBlending over the opaque WebGL video background ---------- */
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
  table.add(sparks);
  disposables.push(dot, sparkGeometry, sparkMaterial);

  const TINTS: [number, number, number][] = [
    [1.0, 0.84, 0.30], /* warm gold */
    [1.0, 0.96, 0.85], /* starlight white */
    [1.0, 0.45, 0.78], /* Milka Boo pink */
    [1.0, 0.32, 0.45], /* festive berry red */
    [0.42, 0.95, 1.0], /* frosty cyan */
    [0.36, 0.96, 0.65], /* emerald mint */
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

  /* ---------- rich multi-sized 3D snowfall over and around the card ---------- */
  const snow3D = createSnow3D();
  table.add(snow3D.points);
  disposables.push(snow3D);

  const head = new THREE.Vector3();
  const worldScale = new THREE.Vector3();
  const tintColor = new THREE.Color();
  let sparkDebt = 0;
  let twinkleDebt = 0;
  let trailDebt = 0;
  let fit = 1;

  function update(time: number, dt: number, presence: number, aspect: number, ambientLight?: CardLightSample) {
    fit = aspect / AR.card.aspect;
    root.visible = presence > 0.001;
    if (!root.visible) {
      for (const s of standing) s.popped = false;
      return;
    }

    const t = presence * REVEAL;
    shadowCatcher.scale.set(1, fit, 1);
    for (const mixer of mixers) mixer.update(dt);

    /* gently adapt scene lighting balance to real room brightness & warmth (always keeping colours vibrant) */
    if (ambientLight) {
      const lumaScale = 0.88 + clamp01(ambientLight.luma) * 0.28;
      const maxC = Math.max(0.01, ambientLight.r, ambientLight.g, ambientLight.b);
      /* blend 35% of room paper white-balance into warm festive key colour */
      tintColor.setRGB(
        0.65 * 1.0 + 0.35 * (ambientLight.r / maxC),
        0.65 * 0.945 + 0.35 * (ambientLight.g / maxC),
        0.65 * 0.835 + 0.35 * (ambientLight.b / maxC),
      );
      keyLight.color.copy(tintColor);
      keyLight.intensity = 1.85 * lumaScale;
      hemi.intensity = 1.15 * lumaScale;
    }

    /* animated festive point lights breathing softly */
    const lit = clamp01(presence * 2.2);
    warmTopLight.intensity = lit * (0.95 + 0.28 * Math.sin(time * 2.7));
    warmTopLight.position.z = -0.35 * fit;
    berryLeftLight.intensity = lit * (0.72 + 0.22 * Math.sin(time * 3.2 + 1.3));
    goldRightLight.intensity = lit * (0.78 + 0.22 * Math.sin(time * 2.9 + 2.6));
    frontBobaLight.intensity = lit * (0.68 + 0.18 * Math.sin(time * 2.3 + 4.1));
    frontBobaLight.position.z = 0.46 * fit;

    /* scale point sizes to the card's current world size */
    root.getWorldScale(worldScale);
    sparkMaterial.size = 0.048 * worldScale.x;

    /* entrance sparks racing round the border */
    if (t < SPARK_TRAVEL) {
      sparkDebt += dt * 195;
      while (sparkDebt >= 1) {
        sparkDebt--;
        borderPoint(clamp01(t / SPARK_TRAVEL), Math.random() < 0.5 ? -1 : 1, head);
        emit(head.x, 0.014, head.z * fit, 0.11, 0.14, 0.72);
      }
    }

    /* pop up each border item as the spark reaches it */
    for (const s of standing) {
      const grown = clamp01((t - s.at) / POP);
      const k = grown <= 0 ? 0.0001 : easeOutBack(grown);
      s.pivot.scale.set(k, k, k);
      s.pivot.rotation.y = (1 - grown) * -1.35;
      const out = 1 + (1 - Math.min(1, k)) * 0.22;
      s.pivot.position.x = s.item.x * out;
      s.pivot.position.z = s.item.z * fit * out;

      if (s.item.lively && grown >= 1) {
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
      if (s.snowBase) {
        s.snowBase.visible = grown > 0;
        s.snowBase.position.z = s.item.z * fit;
      }
      if (s.spill && s.spillMat) {
        s.spill.visible = grown > 0;
        s.spill.position.z = s.item.z * fit;
        const pulse = 0.78 + 0.22 * Math.sin(time * 2.6 + s.phase);
        s.spillMat.opacity = grown * 0.62 * pulse;
      }

      if (grown > 0 && !s.popped) {
        s.popped = true;
        for (let i = 0; i < 8; i++) {
          emit(s.item.x, (s.item.lift ?? 0) + s.item.height * 0.3, s.item.z * fit, 0.24, 0.22, 0.65);
        }
      }
      if (grown <= 0) s.popped = false;
    }

    const shadowAlpha = clamp01(presence * 3);
    aoMaterial.opacity = shadowAlpha;
    snowBaseMat.opacity = shadowAlpha * 0.85;
    shadowCatcherMat.opacity = 0.30 * shadowAlpha;

    /* vivid glowing bulbs & golden star */
    bulbGlow.emissiveIntensity = t < SPARK_TRAVEL ? 0.6 : 1.55 + 0.65 * Math.sin(time * 3.4);
    starGlow.emissiveIntensity = 0.75 + 0.35 * Math.sin(time * 4.2);

    /* 4 corner anchor brackets shimmer crisply on lock-in, then fade seamlessly into the diorama */
    cornerAnchors.update(time, t, fit);

    /* update glowing multi-coloured 3D fairy-light halos */
    fairyLights.update(time, t, fit, worldScale.x);

    /* Santa circling above the top edge */
    const a = (time / LAP) * Math.PI * 2;
    const vx = Math.sin(a) * FLIGHT.x;
    const vz = Math.cos(a) * FLIGHT.depth;
    const up = clamp01((t - SANTA_AT) / 0.7);
    santa.position.set(
      -Math.cos(a) * FLIGHT.x,
      (FLIGHT.height + Math.sin(a * 2) * 0.025) * (0.55 + 0.45 * up),
      FLIGHT.z * fit + Math.sin(a) * FLIGHT.depth,
    );
    santa.rotation.set(-Math.cos(a * 2) * 0.12, Math.atan2(vx, vz), -Math.cos(a) * 0.3);
    santa.scale.setScalar(up <= 0 ? 0.0001 : easeOutBack(up));
    team.forEach((deer, i) => {
      deer.rotation.x = Math.sin(time * 9 + i * 1.6) * 0.16;
      deer.position.y = 0.1 + Math.abs(Math.sin(time * 9 + i * 1.6)) * 0.22;
    });
    if (up > 0.5) {
      trailDebt += dt * 32;
      while (trailDebt >= 1) {
        trailDebt--;
        const yaw = santa.rotation.y;
        emit(
          santa.position.x - Math.sin(yaw) * 0.13,
          santa.position.y,
          santa.position.z - Math.cos(yaw) * 0.13,
          0.06,
          -0.02,
          1.15,
        );
      }
    }

    /* continuous festive border twinkles */
    if (t >= SPARK_TRAVEL) {
      twinkleDebt += dt * 15;
      while (twinkleDebt >= 1) {
        twinkleDebt--;
        borderPoint(Math.random(), Math.random() < 0.5 ? -1 : 1, head);
        emit(
          head.x + (Math.random() - 0.5) * 0.06,
          Math.random() * 0.12,
          head.z * fit + (Math.random() - 0.5) * 0.06,
          0.03,
          0.06,
          1.25,
        );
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

    /* rich swirling 3D snow */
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

/* ---------- 4 corner anchor markers (locks visually onto the 4 card corners & imagined card plane) ---------- */

type CornerAnchorMarkers = {
  group: THREE.Group;
  update(time: number, revealTime: number, fit: number): void;
  dispose(): void;
};

function createCornerAnchorMarkers(): CornerAnchorMarkers {
  const group = new THREE.Group();
  const arm = 0.085;
  const thick = 0.011;
  const cornerSigns: [number, number][] = [
    [-1, -1], /* TL */
    [1, -1],  /* TR */
    [1, 1],   /* BR */
    [-1, 1],  /* BL */
  ];

  const barGeo = new THREE.PlaneGeometry(1, 1);
  const dotGeo = new THREE.CircleGeometry(0.014, 16);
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
    /* horizontal arm running inward from corner */
    const hBar = new THREE.Mesh(barGeo, bracketMat);
    hBar.rotation.x = -Math.PI / 2;
    hBar.scale.set(arm, thick, 1);
    hBar.position.set(-sx * (arm * 0.5), 0.004, 0);
    c.add(hBar);

    /* vertical arm running inward from corner */
    const vBar = new THREE.Mesh(barGeo, bracketMat);
    vBar.rotation.x = -Math.PI / 2;
    vBar.scale.set(thick, arm, 1);
    vBar.position.set(0, 0.004, -sz * (arm * 0.5));
    c.add(vBar);

    /* anchor point node right at the corner intersection */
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
      /* bright crisp lock-in flash during the first ~1.3s, fading smoothly as border models pop up */
      const fadeIn = clamp01(revealTime / 0.22);
      const fadeOut = 1 - clamp01((revealTime - 0.75) / 0.85);
      const vis = fadeIn * fadeOut;
      group.visible = vis > 0.005;
      if (!group.visible) return;

      const pulse = 0.85 + 0.15 * Math.sin(time * 9);
      const snap = 1 + (1 - fadeIn) * 0.08;
      bracketMat.opacity = vis * 0.9 * pulse;
      dotMat.opacity = vis * 0.95;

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

/* ---------- glowing 3D multi-coloured fairy lights & tree star halos ---------- */

type FairyLights = {
  points: THREE.Points;
  update(time: number, revealTime: number, fit: number, worldScale: number): void;
  dispose(): void;
};

function createFairyLights(): FairyLights {
  type Bulb = { x: number; y: number; z: number; color: [number, number, number]; size: number; phase: number; at: number };
  const bulbs: Bulb[] = [];

  const PALETTE: [number, number, number][] = [
    [1.0, 0.85, 0.25], /* warm gold */
    [1.0, 0.24, 0.44], /* ruby red */
    [0.24, 0.96, 0.62], /* emerald */
    [1.0, 0.46, 0.80], /* Milka Boo pink */
    [0.34, 0.86, 1.0], /* icy cyan */
    [1.0, 0.62, 0.18], /* warm tangerine */
  ];

  /* 1. Glowing festoon bulbs along the top light string */
  const topBulbs = 22;
  for (let i = 0; i < topBulbs; i++) {
    const u = i / (topBulbs - 1);
    const x = -0.38 + u * 0.76;
    /* gentle 4-span festoon sag matching the 4 lightString segments */
    const segU = (u * 4) % 1;
    const sag = Math.sin(segU * Math.PI) * 0.022;
    const z = -0.37;
    bulbs.push({
      x,
      y: 0.155 - sag,
      z,
      color: PALETTE[i % PALETTE.length],
      size: 0.062,
      phase: i * 0.95,
      at: alongBorder(x, z) * SPARK_TRAVEL,
    });
  }

  /* 2. Glowing star toppers & spiral fairy ornaments on all three Christmas trees */
  const trees = [
    { x: -0.44, z: -0.35, h: 0.34 },
    { x: 0.45, z: -0.37, h: 0.39 },
    { x: 0.48, z: -0.12, h: 0.26 },
  ];
  trees.forEach((tr, ti) => {
    const at = alongBorder(tr.x, tr.z) * SPARK_TRAVEL;
    /* bright golden star halo right at the treetop */
    bulbs.push({
      x: tr.x,
      y: tr.h * 1.01,
      z: tr.z,
      color: [1.0, 0.9, 0.35],
      size: 0.125,
      phase: ti * 2.1,
      at,
    });
    /* colourful twinkling lights spiraling round each tree */
    const count = 9;
    for (let k = 0; k < count; k++) {
      const frac = 0.22 + (k / (count - 1)) * 0.65;
      const rad = (1 - frac) * tr.h * 0.36 + 0.015;
      const ang = k * 2.25 + ti * 1.4;
      bulbs.push({
        x: tr.x + Math.cos(ang) * rad,
        y: tr.h * frac,
        z: tr.z + Math.sin(ang) * rad,
        color: PALETTE[(k + ti * 2) % PALETTE.length],
        size: 0.056,
        phase: k * 1.3 + ti,
        at,
      });
    }
  });

  /* 3. Delicate fairy-light glow accenting the left, right, and bottom borders */
  const borderLights: [number, number, number][] = [
    [-0.49, 0.035, -0.22],
    [-0.49, 0.032, -0.07],
    [-0.49, 0.032, 0.08],
    [-0.48, 0.035, 0.24],
    [0.49, 0.032, 0.0],
    [0.49, 0.032, 0.16],
    [0.47, 0.035, 0.29],
    [-0.36, 0.032, 0.36],
    [-0.16, 0.032, 0.38],
    [-0.02, 0.055, 0.39], /* bottom golden star halo */
    [0.13, 0.032, 0.38],
    [0.33, 0.032, 0.35],
  ];
  borderLights.forEach(([x, y, z], i) => {
    const isStar = i === 9;
    bulbs.push({
      x,
      y,
      z,
      color: isStar ? [1.0, 0.9, 0.35] : PALETTE[(i + 3) % PALETTE.length],
      size: isStar ? 0.095 : 0.05,
      phase: i * 1.45,
      at: alongBorder(x, z) * SPARK_TRAVEL,
    });
  });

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
        float twinkle = 0.70 + 0.30 * sin(uTime * 3.8 + aPhase);
        vPulse = twinkle * aVis;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float dist = max(0.2, -mv.z);
        gl_PointSize = clamp((aSize * uScale * (0.85 + 0.2 * twinkle)) / dist, 0.0, 96.0) * step(0.01, aVis);
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vPulse;
      void main() {
        vec2 d = gl_PointCoord - 0.5;
        float r = length(d) * 2.0;
        if (r > 1.0) discard;
        /* hot white bulb centre + luscious coloured soft halo + subtle 4-point star glint */
        float core = exp(-r * r * 14.0);
        float halo = pow(1.0 - r, 2.3) * 0.72;
        float star = (exp(-abs(d.x) * 18.0 - r * 3.8) + exp(-abs(d.y) * 18.0 - r * 3.8)) * (1.0 - r);
        vec3 rgb = vColor * (halo + star * 0.28) + vec3(1.0, 0.98, 0.92) * core * 0.95;
        gl_FragColor = vec4(rgb * vPulse, 1.0);
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 4;

  return {
    points,
    update(time, revealTime, fit, worldScale) {
      mat.uniforms.uTime.value = time;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      mat.uniforms.uScale.value = worldScale * window.innerHeight * dpr * 0.52;
      for (let i = 0; i < n; i++) {
        pos[i * 3 + 2] = bulbs[i].z * fit;
        vis[i] = clamp01((revealTime - bulbs[i].at) / 0.4);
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

/* ---------- lush multi-sized 3D snowfall ---------- */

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
    const x = (Math.random() - 0.5) * 1.55;
    const z = (Math.random() - 0.5) * (2 * HZ + 0.55);
    pos[i * 3] = x;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = z;
    baseZ[i] = z;
    const big = Math.random();
    size[i] = 0.011 + big * big * 0.024;
    speed[i] = 0.055 + (1 - big * 0.4) * 0.085;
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
        gl_PointSize = clamp((aSize * uScale) / dist, 1.5, 42.0);
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      varying float vAlpha;
      void main() {
        vec2 d = gl_PointCoord - 0.5;
        float r = length(d) * 2.0;
        if (r > 1.0) discard;
        /* fluffy snow crystal with bright centre & soft feathery edge */
        float soft = smoothstep(1.0, 0.12, r);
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
        const x = pos[i * 3] + Math.sin(time * 1.15 + p) * 0.032 * dt;
        const zOff = Math.cos(time * 0.85 + p * 1.3) * 0.025;
        if (y < 0) {
          spawn(i, 0.76 + Math.random() * 0.08);
        } else {
          pos[i * 3] = x;
          pos[i * 3 + 1] = y;
        }
        pos[i * 3 + 2] = (baseZ[i] + zOff) * fit;

        /* smooth fade-in at top, gentle melt near paper, and softer presence right over the wish text */
        const curY = pos[i * 3 + 1];
        const yFade = clamp01(curY / 0.07) * clamp01((0.78 - curY) / 0.14);
        const cx = Math.abs(pos[i * 3]) / 0.34;
        const cz = Math.abs(baseZ[i]) / 0.21;
        const centerDist = Math.max(cx, cz);
        const textEase = centerDist < 1 ? 0.32 + 0.68 * centerDist * centerDist : 1;
        const twinkle = 0.8 + 0.2 * Math.sin(time * 3.1 + p * 2.0);
        alpha[i] = yFade * textEase * twinkle * 0.92;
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
 * protecting bright neutral whites (like snow caps and the snowman) from clipping or tinting.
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

    /* vibrance curve: boosts rich mid-saturation hues strongly while keeping clean white snow pure */
    const whiteGuard = Math.max(0, 1 - Math.max(0, luma - 0.85) * 4);
    const boost = 1 + (satBoost - 1) * (1 - sat * 0.28) * whiteGuard;
    r = luma + (r - luma) * boost;
    g = luma + (g - luma) * boost;
    b = luma + (b - luma) * boost;

    /* subtle contrast punch + gentle shadow lift so dark pine needles & berries read crisply */
    r = (r - 0.5) * contrast + 0.52;
    g = (g - 0.5) * contrast + 0.52;
    b = (b - 0.5) * contrast + 0.52;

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
