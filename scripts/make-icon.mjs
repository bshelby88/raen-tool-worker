#!/usr/bin/env node
// Generates a simple brand mark (no fonts): dark tile, USDC-blue ring with a
// centered "R" drawn from geometric strokes. Pure pixels + zlib, no deps.
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const S = 128;
const px = Buffer.alloc(S * S * 4);
const bg = [10, 10, 14, 255];
const blue = [39, 117, 202, 255];
const white = [240, 244, 248, 255];

const set = (x, y, c) => {
  if (x < 0 || y < 0 || x >= S || y >= S) return;
  const i = (y * S + x) * 4;
  px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = c[3];
};
for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) set(x, y, bg);

// ring
const cx = S / 2, cy = S / 2, R = 46, W = 7;
for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
  const d = Math.hypot(x - cx, y - cy);
  if (Math.abs(d - R) <= W / 2) set(x, y, blue);
}
// letter R: stem, bowl, leg
const x0 = 52, top = 44, bot = 84, stemW = 7;
for (let y = top; y <= bot; y++) for (let x = x0; x < x0 + stemW; x++) set(x, y, white);
for (let y = top; y <= top + 20; y++) {
  const t = (y - top) / 20;
  const half = Math.round(Math.sqrt(Math.max(0, 1 - (t * 2 - 1) ** 2)) * 11);
  for (let x = x0 + stemW; x <= x0 + stemW + half; x++) set(x, y, white);
}
for (let i = 0; i < 18; i++) for (let w = 0; w < 5; w++) set(x0 + stemW + 4 + i + w, top + 22 + i, white);
for (let i = 0; i < 22; i++) for (let w = 0; w < stemW; w++) set(x0 + 16 + i + w, top + 40 + i, white);

// PNG encoding
const raw = Buffer.alloc((S * 4 + 1) * S);
for (let y = 0; y < S; y++) {
  raw[y * (S * 4 + 1)] = 0;
  px.copy(raw, y * (S * 4 + 1) + 1, y * S * 4, (y + 1) * S * 4);
}
const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
};
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(S, 0); ihdr.writeUInt32BE(S, 4);
ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr),
  chunk('IDAT', deflateSync(raw)),
  chunk('IEND', Buffer.alloc(0)),
]);
const out = process.argv[2] ?? 'icon.png';
writeFileSync(out, png);
console.log(`wrote ${out}: ${png.length} bytes, ${S}x${S}`);
