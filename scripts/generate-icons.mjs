// Generates the PWA icons as real PNGs with no image dependencies.
// Run: node scripts/generate-icons.mjs
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "icons");

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function png(width, height, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (width * 4 + 1);
    raw[rowStart] = 0; // filter: none
    rgba.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const mix = (a, b, t) => a + (b - a) * t;

/** Rounded-rectangle coverage with 1px antialiasing via 3x3 supersampling. */
function inRoundRect(x, y, x0, y0, x1, y1, r) {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false;
  const cx = Math.min(Math.max(x, x0 + r), x1 - r);
  const cy = Math.min(Math.max(y, y0 + r), y1 - r);
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r + 0.0001;
}

function draw(size, { maskable }) {
  const S = size;
  const u = S / 512;
  const bg = Buffer.alloc(S * S * 4);
  const pad = maskable ? 0.82 : 1;
  const cx = S / 2;
  // Microphone geometry, scaled around the centre for the maskable variant.
  const mic = (v) => cx + (v - 256) * u * pad;
  const micy = (v) => cx + (v - 256) * u * pad;

  const capTop = micy(126);
  const capBottom = micy(276);
  const capHalf = 52 * u * pad;
  const arcCy = micy(206);
  const rOuter = 142 * u * pad;
  const rInner = 114 * u * pad;

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4;
      // Background: warm orange vertical gradient, rounded square unless maskable.
      const t = y / S;
      let r = mix(224, 176, t);
      let g = mix(112, 74, t);
      let b = mix(58, 34, t);
      let a = 255;

      if (!maskable) {
        const radius = S * 0.22;
        const inside = inRoundRect(x + 0.5, y + 0.5, 0.5, 0.5, S - 0.5, S - 0.5, radius);
        if (!inside) a = 0;
      }

      // White microphone.
      let white = 0;
      // capsule
      if (inRoundRect(x + 0.5, y + 0.5, mic(204), capTop, mic(308), capBottom, capHalf)) white = 1;
      // arc (bottom half of a thick ring)
      if (white === 0) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - arcCy;
        const d2 = dx * dx + dy * dy;
        if (dy > -1 && d2 <= rOuter * rOuter && d2 >= rInner * rInner) white = 1;
      }
      // stem
      if (white === 0 && inRoundRect(x + 0.5, y + 0.5, mic(240), micy(352), mic(272), micy(392), 8 * u * pad)) white = 1;
      // base bar
      if (white === 0 && inRoundRect(x + 0.5, y + 0.5, mic(196), micy(392), mic(316), micy(408), 8 * u * pad)) white = 1;

      if (white) {
        r = 255;
        g = 252;
        b = 246;
      }

      bg[i] = Math.round(r);
      bg[i + 1] = Math.round(g);
      bg[i + 2] = Math.round(b);
      bg[i + 3] = a;
    }
  }
  return png(S, S, bg);
}

mkdirSync(OUT, { recursive: true });
const targets = [
  { file: "icon-192.png", size: 192, maskable: false },
  { file: "icon-512.png", size: 512, maskable: false },
  { file: "icon-maskable-512.png", size: 512, maskable: true },
  { file: "apple-touch-icon.png", size: 180, maskable: true },
];
for (const t of targets) {
  writeFileSync(join(OUT, t.file), draw(t.size, { maskable: t.maskable }));
  console.log("wrote", t.file);
}
