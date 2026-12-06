/**
 * One-shot: PWA / store icons + PWABuilder screenshot placeholders.
 * Run: bun scripts/gen-pwa-icons.ts
 *
 * Full-bleed opaque background (#0f172a); mark inset ~20% so a circular
 * mask does not clip it. Same geometry as favicon.svg (viewBox 0..64):
 * letter M + spark.
 */
import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";

const PUBLIC_DIR = path.resolve(
  import.meta.dir,
  "../packages/cli/templates/shared/packages/ui/public",
);
const MOBILE_ASSETS = path.resolve(
  import.meta.dir,
  "../packages/cli/templates/shared/apps/mobile/assets",
);
const CHROME_ICONS = path.resolve(
  import.meta.dir,
  "../packages/cli/templates/shared/apps/browser/icons",
);
const DESKTOP_BUILD = path.resolve(
  import.meta.dir,
  "../packages/cli/templates/shared/apps/desktop/build",
);

const BG = { r: 0x0f, g: 0x17, b: 0x2a };
const FG = { r: 0x38, g: 0xbd, b: 0xf8 };
const SPARK = { r: 0x7d, g: 0xd3, b: 0xfc };
const SPARK_CORE = { r: 0xe0, g: 0xf2, b: 0xfe };

function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i]!;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const typeBytes = Buffer.from(type, "ascii");
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([typeBytes, Buffer.from(data)]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function distToSegment(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function onStroke(
  px: number,
  py: number,
  points: Array<[number, number]>,
  stroke: number,
): boolean {
  for (let i = 0; i < points.length - 1; i++) {
    const [x1, y1] = points[i]!;
    const [x2, y2] = points[i + 1]!;
    if (distToSegment(px, py, x1, y1, x2, y2) <= stroke / 2) return true;
  }
  return false;
}

function inSpark(
  px: number,
  py: number,
  cx: number,
  cy: number,
  size: number,
): "outer" | "core" | null {
  const dx = Math.abs(px - cx);
  const dy = Math.abs(py - cy);
  // Diamond / 4-point star approx
  const outer = dx / size + dy / (size * 1.4);
  if (outer <= 1) {
    if (Math.hypot(px - cx, py - cy) <= size * 0.28) return "core";
    return "outer";
  }
  return null;
}

function encodePng(size: number): Buffer {
  // ~20% padding each side → mark in center 60%
  const pad = size * 0.2;
  const content = size - pad * 2;
  const scale = content / 64;
  const ox = pad;
  const oy = pad;

  const stroke = 4.5 * scale;
  // M path: M16 46 V22 L28 40 L36 22 V46  → polyline in viewBox space
  const mPoints: Array<[number, number]> = [
    [ox + 16 * scale, oy + 46 * scale],
    [ox + 16 * scale, oy + 22 * scale],
    [ox + 28 * scale, oy + 40 * scale],
    [ox + 36 * scale, oy + 22 * scale],
    [ox + 36 * scale, oy + 46 * scale],
  ];
  const sparkCx = ox + 48 * scale;
  const sparkCy = oy + 18.8 * scale;
  const sparkSize = 5.5 * scale;

  const raw = Buffer.alloc((size * 4 + 1) * size);
  let offset = 0;

  for (let y = 0; y < size; y++) {
    raw[offset++] = 0; // filter none
    for (let x = 0; x < size; x++) {
      let r = BG.r;
      let g = BG.g;
      let b = BG.b;
      const px = x + 0.5;
      const py = y + 0.5;
      if (onStroke(px, py, mPoints, stroke)) {
        r = FG.r;
        g = FG.g;
        b = FG.b;
      }
      const spark = inSpark(px, py, sparkCx, sparkCy, sparkSize);
      if (spark === "core") {
        r = SPARK_CORE.r;
        g = SPARK_CORE.g;
        b = SPARK_CORE.b;
      } else if (spark === "outer") {
        r = SPARK.r;
        g = SPARK.g;
        b = SPARK.b;
      }
      raw[offset++] = r;
      raw[offset++] = g;
      raw[offset++] = b;
      raw[offset++] = 255;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    signature,
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", new Uint8Array()),
  ]);
}

function encodeScreenshot(width: number, height: number): Buffer {
  const surface = { r: 0x1e, g: 0x29, b: 0x3b };
  const accent = { r: 0x38, g: 0xbd, b: 0xf8 };
  const textBand = { r: 0x0f, g: 0x17, b: 0x2a };

  const raw = Buffer.alloc((width * 4 + 1) * height);
  let offset = 0;
  const headerH = Math.round(height * 0.12);
  const navH = Math.round(height * 0.08);

  for (let y = 0; y < height; y++) {
    raw[offset++] = 0;
    for (let x = 0; x < width; x++) {
      let r = surface.r;
      let g = surface.g;
      let b = surface.b;
      if (y < headerH) {
        r = textBand.r;
        g = textBand.g;
        b = textBand.b;
      } else if (y < headerH + navH) {
        r = 0x33;
        g = 0x41;
        b = 0x55;
      } else if (x > width * 0.08 && x < width * 0.92 && y > height * 0.25 && y < height * 0.55) {
        r = 0x15;
        g = 0x23;
        b = 0x42;
      } else if (Math.hypot(x - width * 0.5, y - height * 0.78) < Math.min(width, height) * 0.06) {
        r = accent.r;
        g = accent.g;
        b = accent.b;
      }
      raw[offset++] = r;
      raw[offset++] = g;
      raw[offset++] = b;
      raw[offset++] = 255;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    signature,
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", new Uint8Array()),
  ]);
}

mkdirSync(PUBLIC_DIR, { recursive: true });
mkdirSync(MOBILE_ASSETS, { recursive: true });
mkdirSync(CHROME_ICONS, { recursive: true });
mkdirSync(DESKTOP_BUILD, { recursive: true });

for (const size of [48, 96, 128, 192, 256, 512] as const) {
  const file = path.join(PUBLIC_DIR, `pwa-${size}.png`);
  writeFileSync(file, encodePng(size));
  console.log(`wrote ${file}`);
}

for (const size of [192, 512] as const) {
  const file = path.join(PUBLIC_DIR, `pwa-${size}-maskable.png`);
  writeFileSync(file, encodePng(size));
  console.log(`wrote ${file}`);
}

writeFileSync(path.join(PUBLIC_DIR, "screenshot-wide.png"), encodeScreenshot(1280, 720));
console.log(`wrote ${path.join(PUBLIC_DIR, "screenshot-wide.png")}`);
writeFileSync(path.join(PUBLIC_DIR, "screenshot-narrow.png"), encodeScreenshot(720, 1280));
console.log(`wrote ${path.join(PUBLIC_DIR, "screenshot-narrow.png")}`);

// Chrome MV3 toolbar / store icons
for (const size of [16, 48, 128] as const) {
  const file = path.join(CHROME_ICONS, `icon-${size}.png`);
  writeFileSync(file, encodePng(size));
  console.log(`wrote ${file}`);
}

// Electron-builder buildResources icon (PNG; builder converts per platform)
const desktopIcon = encodePng(512);
writeFileSync(path.join(DESKTOP_BUILD, "icon.png"), desktopIcon);
console.log(`wrote ${path.join(DESKTOP_BUILD, "icon.png")}`);

// Expo app icon + adaptive foreground (same mark, full-bleed BG)
const icon1024 = encodePng(1024);
writeFileSync(path.join(MOBILE_ASSETS, "icon.png"), icon1024);
writeFileSync(path.join(MOBILE_ASSETS, "adaptive-icon.png"), icon1024);
console.log(`wrote ${path.join(MOBILE_ASSETS, "icon.png")}`);
console.log(`wrote ${path.join(MOBILE_ASSETS, "adaptive-icon.png")}`);
