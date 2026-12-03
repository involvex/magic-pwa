/**
 * One-shot: write padded maskable PNGs matching the shared favicon mark.
 * Run: bun scripts/gen-pwa-icons.ts
 *
 * Full-bleed opaque background (#0f172a); mark inset ~20% so a circular
 * mask does not clip it. Same geometry as favicon.svg (viewBox 0..64).
 */
import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";

const OUT_DIR = path.resolve(
  import.meta.dir,
  "../packages/cli/templates/shared/src/renderer/public",
);

const BG = { r: 0x0f, g: 0x17, b: 0x2a };
const FG = { r: 0x38, g: 0xbd, b: 0xf8 };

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

function onTriangleStroke(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  stroke: number,
): boolean {
  const d1 = distToSegment(px, py, ax, ay, bx, by);
  const d2 = distToSegment(px, py, bx, by, cx, cy);
  const d3 = distToSegment(px, py, cx, cy, ax, ay);
  return Math.min(d1, d2, d3) <= stroke / 2;
}

function encodePng(size: number): Buffer {
  // ~20% padding each side → mark in center 60%
  const pad = size * 0.2;
  const content = size - pad * 2;
  const scale = content / 64;
  const ox = pad;
  const oy = pad;

  const stroke = 4 * scale;
  const ax = ox + 18 * scale;
  const ay = oy + 40 * scale;
  const bx = ox + 32 * scale;
  const by = oy + 16 * scale;
  const cx = ox + 46 * scale;
  const cy = oy + 40 * scale;
  const circleCx = ox + 32 * scale;
  const circleCy = oy + 44 * scale;
  const circleR = 4 * scale;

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
      if (onTriangleStroke(px, py, ax, ay, bx, by, cx, cy, stroke)) {
        r = FG.r;
        g = FG.g;
        b = FG.b;
      }
      if (Math.hypot(px - circleCx, py - circleCy) <= circleR) {
        r = FG.r;
        g = FG.g;
        b = FG.b;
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

mkdirSync(OUT_DIR, { recursive: true });
for (const size of [192, 512] as const) {
  const file = path.join(OUT_DIR, `pwa-${size}.png`);
  writeFileSync(file, encodePng(size));
  console.log(`wrote ${file}`);
}
