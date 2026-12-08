const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const sharp = require("sharp");

/**
 * Generates full-HD (1920x1080) hero assets directly from public/video/Home_Page_Video.mp4:
 * - bg.webp: Full 1920x1080 dead-center frame (q=98, sharp_yuv) for crisp stall, sign, cups, and meadow.
 * - cow_01.webp .. cow_57.webp: Full-resolution 440x400 cropped cow gaze patches with a 16px cosine-feathered
 *   alpha edge so every gaze frame composites seamlessly at 1:1 native 1080p pixels onto bg.webp.
 *
 * Frame mapping (0-indexed source frames from Home_Page_Video.mp4):
 * - Indices 0..37 (cow_01..cow_38): source frames 168 down to 131 (Far Left "About Us" -> Dead Center)
 * - Indices 38..56 (cow_39..cow_57): source frames 20 up to 38 (Center-Right -> Far Right "Menu")
 */
const ROOT = path.resolve(__dirname, "..");
const VIDEO_PATH = path.join(ROOT, "public/video/Home_Page_Video.mp4");
const OUT_DIR = path.join(ROOT, "public/images/hero-frames");

const COW_BOX = { x: 740, y: 360, w: 440, h: 400 };
const FEATHER_PX = 16;

const LEFT_TO_CENTER = [];
for (let n = 168; n >= 131; n--) LEFT_TO_CENTER.push(n); // 38 frames (index 37 = n=131 dead center)

const CENTER_TO_RIGHT = [];
for (let n = 20; n <= 38; n++) CENTER_TO_RIGHT.push(n); // 19 frames

const ORDERED_FRAMES = [...LEFT_TO_CENTER, ...CENTER_TO_RIGHT];
const CENTER_SOURCE_FRAME = 131;

function hasCwebp() {
  try {
    execFileSync("cwebp", ["-version"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

function buildFeatherMask(width, height, feather) {
  const mask = Buffer.alloc(width * height);
  for (let y = 0; y < height; y++) {
    const dy = Math.min(y, height - 1 - y);
    const ay = dy >= feather ? 1 : 0.5 - 0.5 * Math.cos((Math.PI * (dy + 0.5)) / feather);
    for (let x = 0; x < width; x++) {
      const dx = Math.min(x, width - 1 - x);
      const ax = dx >= feather ? 1 : 0.5 - 0.5 * Math.cos((Math.PI * (dx + 0.5)) / feather);
      mask[y * width + x] = Math.round(ax * ay * 255);
    }
  }
  return mask;
}

async function encodeWebp(inputPng, outputWebp, { quality, useCwebp, hasAlpha }) {
  if (useCwebp) {
    const args = ["-quiet", "-q", String(quality), "-m", "6", "-sharp_yuv"];
    if (hasAlpha) args.push("-alpha_q", "100");
    args.push(inputPng, "-o", outputWebp);
    execFileSync("cwebp", args);
    return;
  }
  await sharp(inputPng)
    .webp({ quality, effort: 6, smartSubsample: true, alphaQuality: 100 })
    .toFile(outputWebp);
}

async function main() {
  if (!fs.existsSync(VIDEO_PATH)) {
    throw new Error(`Source video not found: ${VIDEO_PATH}`);
  }

  const useCwebp = hasCwebp();
  console.log(`Encoding with ${useCwebp ? "cwebp (-sharp_yuv -m 6)" : "sharp webp"}...`);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "milkaboo-hero-"));
  try {
    // Extract exact needed source frames (20..38 and 131..168) at native 1920x1080 lossless PNG
    const extracted = [...CENTER_TO_RIGHT, ...LEFT_TO_CENTER.slice().reverse()]; // ascending: 20..38, 131..168
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-v",
        "error",
        "-i",
        VIDEO_PATH,
        "-vf",
        "select='between(n,20,38)+between(n,131,168)'",
        "-fps_mode",
        "vfr",
        path.join(tmpDir, "src_%03d.png"),
      ],
      { stdio: "inherit" }
    );

    const frameFileBySourceN = new Map();
    extracted.forEach((n, i) => {
      frameFileBySourceN.set(n, path.join(tmpDir, `src_${String(i + 1).padStart(3, "0")}.png`));
    });

    fs.mkdirSync(OUT_DIR, { recursive: true });
    for (const f of fs.readdirSync(OUT_DIR)) {
      if (f.endsWith(".webp")) fs.unlinkSync(path.join(OUT_DIR, f));
    }

    // 1. Encode full 1920x1080 dead-center base image
    const bgSrc = frameFileBySourceN.get(CENTER_SOURCE_FRAME);
    const bgOut = path.join(OUT_DIR, "bg.webp");
    await encodeWebp(bgSrc, bgOut, { quality: 98, useCwebp, hasAlpha: false });
    const bgBytes = fs.statSync(bgOut).size;
    console.log(`bg.webp (1920x1080): ${(bgBytes / 1024).toFixed(1)} KB`);

    // 2. Encode all 57 feathered native-1080p cow patches
    const alphaMask = buildFeatherMask(COW_BOX.w, COW_BOX.h, FEATHER_PX);
    const tmpPatchPng = path.join(tmpDir, "patch.png");
    let cowTotalBytes = 0;

    for (let i = 0; i < ORDERED_FRAMES.length; i++) {
      const srcN = ORDERED_FRAMES[i];
      const srcPng = frameFileBySourceN.get(srcN);
      const outWebp = path.join(OUT_DIR, `cow_${String(i + 1).padStart(2, "0")}.webp`);

      const { data: rgb } = await sharp(srcPng)
        .extract({ left: COW_BOX.x, top: COW_BOX.y, width: COW_BOX.w, height: COW_BOX.h })
        .removeAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });

      const rgba = Buffer.alloc(COW_BOX.w * COW_BOX.h * 4);
      for (let p = 0; p < COW_BOX.w * COW_BOX.h; p++) {
        rgba[p * 4] = rgb[p * 3];
        rgba[p * 4 + 1] = rgb[p * 3 + 1];
        rgba[p * 4 + 2] = rgb[p * 3 + 2];
        rgba[p * 4 + 3] = alphaMask[p];
      }

      await sharp(rgba, { raw: { width: COW_BOX.w, height: COW_BOX.h, channels: 4 } })
        .png()
        .toFile(tmpPatchPng);

      await encodeWebp(tmpPatchPng, outWebp, { quality: 95, useCwebp, hasAlpha: true });
      cowTotalBytes += fs.statSync(outWebp).size;
    }

    console.log(
      `Done! Generated bg.webp + ${ORDERED_FRAMES.length} cow patches (${((bgBytes + cowTotalBytes) / 1024 / 1024).toFixed(2)} MB total)`
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
