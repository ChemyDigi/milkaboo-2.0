/**
 * Builds the SAMPLE 3D models for the Christmas card AR scene:
 *
 *   public/christmas/models/pine-tree.glb
 *   public/christmas/models/santa-sleigh.glb
 *   public/christmas/models/gift.glb
 *
 * They are placeholders, modelled from boxes, cones and blobs so the campaign can be tested before
 * the real artwork exists. To use final models, export them as .glb with the same file names and
 * the same conventions, and nothing else needs to change:
 *
 *   - Y is up, and the model stands on y = 0
 *   - pine tree and gift: about 1 unit tall / wide (the scene scales them)
 *   - sleigh: flies towards +Z, about 2 units long including the reindeer
 *
 * Run:  node scripts/build_christmas_models.mjs
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as THREE from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/* GLTFExporter reads its binary buffer through the browser's FileReader, which Node does not have */
globalThis.FileReader ??= class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((buffer) => {
      this.result = buffer;
      this.onloadend?.();
    });
  }
};

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public", "christmas", "models");

const C = {
  pineDark: "#1f6b3a",
  pineMid: "#2f8f4e",
  pineLight: "#4fb26a",
  snow: "#ffffff",
  trunk: "#7a4a2a",
  star: "#ffd23f",
  red: "#d9272e",
  redDark: "#a81c22",
  gold: "#f2b632",
  skin: "#f6c9a8",
  black: "#2a2230",
  sack: "#8a5a34",
  fur: "#9a6a3c",
  furDark: "#6f4826",
  antler: "#e9d9b8",
  pink: "#ff7cbe" /* the Milka Boo cow's cheeks */,
  lilac: "#b99be0",
  teal: "#3fb7c4",
};

/** One flat-shaded, vertex-coloured part. `color` is a hex string or (x, y, z) => hex string. */
function part(geometry, color, { at = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1] } = {}) {
  let g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  g.deleteAttribute("uv");
  g.applyMatrix4(
    new THREE.Matrix4().compose(
      new THREE.Vector3(...at),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
      new THREE.Vector3(...scale),
    ),
  );
  g.computeVertexNormals();
  const pos = g.getAttribute("position");
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    c.set(typeof color === "function" ? color(pos.getX(i), pos.getY(i), pos.getZ(i)) : color);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return g;
}

/** Merges parts into a single mesh: one draw call per model on the phone. */
function meshOf(name, parts, material = {}) {
  const mesh = new THREE.Mesh(
    mergeGeometries(parts),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, ...material }),
  );
  mesh.name = name;
  return mesh;
}

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const blob = (r, detail = 1) => new THREE.IcosahedronGeometry(r, detail);
const cone = (r, h, seg = 7) => new THREE.ConeGeometry(r, h, seg);
const rod = (r0, r1, h, seg = 6) => new THREE.CylinderGeometry(r0, r1, h, seg);

/* ---------- pine tree: four tiers, snow on the branch tips, a star ---------- */
function pineTree() {
  const tiers = [
    { r: 0.36, h: 0.34, y: 0.14, color: C.pineDark },
    { r: 0.29, h: 0.3, y: 0.33, color: C.pineMid },
    { r: 0.22, h: 0.27, y: 0.5, color: C.pineMid },
    { r: 0.15, h: 0.25, y: 0.66, color: C.pineLight },
  ];
  const parts = [part(rod(0.045, 0.06, 0.18), C.trunk, { at: [0, 0.09, 0] })];
  tiers.forEach((t, i) => {
    /* three bands per tier: only the lowest edge, the branch tips, is frosted */
    const frost = t.y + 0.01;
    parts.push(
      part(new THREE.ConeGeometry(t.r, t.h, 7, 3), (x, y) => (y < frost ? C.snow : t.color), {
        at: [0, t.y + t.h / 2, 0],
        rot: [0, i * 0.45, 0],
      }),
    );
  });
  parts.push(part(cone(0.07, 0.1), C.snow, { at: [0, 0.89, 0] }));
  parts.push(part(new THREE.OctahedronGeometry(0.06), C.star, { at: [0, 0.99, 0], scale: [1, 1.25, 0.6] }));
  const root = new THREE.Group();
  root.name = "PineTree";
  root.add(meshOf("PineTreeMesh", parts));
  return root;
}

/* ---------- gift: the box and the ribbon are separate meshes so the scene can tint the box ---------- */
function gift() {
  const root = new THREE.Group();
  root.name = "Gift";
  root.add(meshOf("GiftBox", [part(box(0.8, 0.7, 0.8), C.snow, { at: [0, 0.35, 0] }), part(box(0.86, 0.14, 0.86), C.snow, { at: [0, 0.72, 0] })]));
  root.add(
    meshOf("GiftRibbon", [
      part(box(0.16, 0.81, 0.88), C.gold, { at: [0, 0.4, 0] }),
      part(box(0.88, 0.81, 0.16), C.gold, { at: [0, 0.4, 0] }),
      part(blob(0.13, 0), C.gold, { at: [-0.13, 0.88, 0], scale: [1.2, 0.8, 0.7] }),
      part(blob(0.13, 0), C.gold, { at: [0.13, 0.88, 0], scale: [1.2, 0.8, 0.7] }),
    ]),
  );
  return root;
}

/* ---------- Santa, his sleigh and two reindeer, flying towards +Z ---------- */
function reindeer(x, z, noseColor, stride) {
  const p = [];
  const at = (px, py, pz) => [x + px, py, z + pz];
  p.push(part(box(0.15, 0.17, 0.4), C.fur, { at: at(0, 0.36, 0) }));
  p.push(part(box(0.11, 0.1, 0.12), C.antler, { at: at(0, 0.3, 0) })); /* pale belly */
  p.push(part(box(0.09, 0.22, 0.1), C.fur, { at: at(0, 0.5, 0.2), rot: [0.55, 0, 0] })); /* neck */
  p.push(part(box(0.11, 0.11, 0.2), C.fur, { at: at(0, 0.62, 0.32) })); /* head */
  p.push(part(blob(0.035, 0), noseColor, { at: at(0, 0.62, 0.43) }));
  p.push(part(box(0.03, 0.06, 0.03), C.furDark, { at: at(-0.05, 0.69, 0.25), rot: [0, 0, 0.4] })); /* ears */
  p.push(part(box(0.03, 0.06, 0.03), C.furDark, { at: at(0.05, 0.69, 0.25), rot: [0, 0, -0.4] }));
  for (const side of [-1, 1]) {
    p.push(part(box(0.02, 0.16, 0.02), C.antler, { at: at(side * 0.05, 0.76, 0.27), rot: [-0.2, 0, -side * 0.35] }));
    p.push(part(box(0.02, 0.08, 0.02), C.antler, { at: at(side * 0.09, 0.8, 0.3), rot: [0.6, 0, -side * 0.9] }));
    /* legs caught mid-gallop: front pair reaching, back pair pushing off */
    p.push(part(box(0.035, 0.26, 0.035), C.furDark, { at: at(side * 0.05, 0.19, 0.2 + stride * 0.04), rot: [-0.7 * stride, 0, 0] }));
    p.push(part(box(0.035, 0.26, 0.035), C.furDark, { at: at(side * 0.05, 0.19, -0.2 - stride * 0.04), rot: [0.7 * stride, 0, 0] }));
  }
  p.push(part(blob(0.04, 0), C.snow, { at: at(0, 0.42, -0.22) })); /* tail */
  p.push(part(box(0.16, 0.035, 0.05), C.red, { at: at(0, 0.45, 0.1) })); /* harness */
  return p;
}

function santaSleigh() {
  const p = [];
  /* sleigh: tub, raised back, curled front, gold trim and runners */
  p.push(part(box(0.5, 0.2, 0.78), C.red, { at: [0, 0.3, -0.45] }));
  p.push(part(box(0.5, 0.3, 0.1), C.redDark, { at: [0, 0.5, -0.82], rot: [-0.18, 0, 0] }));
  p.push(part(box(0.5, 0.26, 0.1), C.red, { at: [0, 0.44, -0.05], rot: [0.5, 0, 0] }));
  p.push(part(box(0.54, 0.04, 0.82), C.gold, { at: [0, 0.41, -0.45] }));
  for (const side of [-1, 1]) {
    p.push(part(box(0.035, 0.035, 1.0), C.gold, { at: [side * 0.21, 0.07, -0.42] }));
    p.push(part(box(0.035, 0.035, 0.22), C.gold, { at: [side * 0.21, 0.14, 0.15], rot: [-0.8, 0, 0] }));
    p.push(part(box(0.03, 0.14, 0.03), C.gold, { at: [side * 0.21, 0.14, -0.2] }));
    p.push(part(box(0.03, 0.14, 0.03), C.gold, { at: [side * 0.21, 0.14, -0.7] }));
    /* reins */
    p.push(part(box(0.012, 0.012, 0.95), C.black, { at: [side * 0.13, 0.5, 0.42], rot: [0.1, 0, 0] }));
  }
  /* Santa */
  p.push(part(blob(0.19), C.red, { at: [0, 0.55, -0.38], scale: [1, 1.1, 0.95] }));
  p.push(part(rod(0.185, 0.19, 0.045, 10), C.black, { at: [0, 0.5, -0.38] })); /* belt */
  p.push(part(box(0.06, 0.05, 0.02), C.gold, { at: [0, 0.5, -0.19] })); /* buckle */
  p.push(part(blob(0.11), C.skin, { at: [0, 0.8, -0.36] }));
  p.push(part(blob(0.11), C.snow, { at: [0, 0.73, -0.3], scale: [1.05, 0.9, 0.8] })); /* beard */
  p.push(part(blob(0.025, 0), C.pink, { at: [0, 0.8, -0.25] })); /* nose */
  p.push(part(rod(0.115, 0.115, 0.05, 10), C.snow, { at: [0, 0.875, -0.37], rot: [-0.15, 0, 0] })); /* hat brim */
  p.push(part(cone(0.105, 0.24, 8), C.red, { at: [0, 0.99, -0.41], rot: [-0.45, 0, 0] }));
  p.push(part(blob(0.04, 0), C.snow, { at: [0, 1.09, -0.47] })); /* pom-pom */
  for (const side of [-1, 1]) {
    p.push(part(box(0.07, 0.07, 0.26), C.red, { at: [side * 0.17, 0.58, -0.24], rot: [0.25, -side * 0.25, 0] }));
    p.push(part(blob(0.045, 0), C.black, { at: [side * 0.14, 0.54, -0.1] })); /* mittens */
  }
  /* sack of presents behind him */
  p.push(part(blob(0.2), C.sack, { at: [0, 0.56, -0.68], scale: [1, 1.05, 0.8] }));
  p.push(part(box(0.13, 0.13, 0.13), C.teal, { at: [-0.08, 0.76, -0.66], rot: [0.3, 0.4, 0.2] }));
  p.push(part(box(0.11, 0.11, 0.11), C.pink, { at: [0.09, 0.75, -0.7], rot: [0.2, -0.5, 0.3] }));
  p.push(part(box(0.09, 0.09, 0.09), C.lilac, { at: [0, 0.8, -0.74], rot: [0.5, 0.2, 0.1] }));
  /* the team */
  p.push(...reindeer(-0.14, 0.72, C.red, 1));
  p.push(...reindeer(0.14, 0.8, C.black, -1));

  const root = new THREE.Group();
  root.name = "SantaSleigh";
  root.add(meshOf("SantaSleighMesh", p));
  return root;
}

async function exportGlb(object, file) {
  const scene = new THREE.Scene();
  scene.add(object);
  const buffer = await new GLTFExporter().parseAsync(scene, { binary: true });
  await writeFile(path.join(OUT, file), Buffer.from(buffer));
  let triangles = 0;
  object.traverse((o) => {
    if (o.isMesh) triangles += o.geometry.getAttribute("position").count / 3;
  });
  console.log(`${file}: ${(buffer.byteLength / 1024).toFixed(1)} KB, ${triangles} triangles`);
}

await mkdir(OUT, { recursive: true });
await exportGlb(pineTree(), "pine-tree.glb");
await exportGlb(gift(), "gift.glb");
await exportGlb(santaSleigh(), "santa-sleigh.glb");
