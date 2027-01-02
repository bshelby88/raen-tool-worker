#!/usr/bin/env node
// Wrap a PNG into a valid single-image ICO (ICO allows an embedded PNG payload).
import { readFileSync, writeFileSync } from 'node:fs';

const png = readFileSync(process.argv[2] ?? 'public/icon.png');
const out = process.argv[3] ?? 'public/favicon.ico';
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0); // reserved
header.writeUInt16LE(1, 2); // type: icon
header.writeUInt16LE(1, 4); // one image
const dir = Buffer.alloc(16);
dir[0] = 128; // width (128)
dir[1] = 128; // height
dir[2] = 0; // palette
dir[3] = 0; // reserved
dir.writeUInt16LE(1, 4); // planes
dir.writeUInt16LE(32, 6); // bpp
dir.writeUInt32LE(png.length, 8); // size
dir.writeUInt32LE(6 + 16, 12); // offset
writeFileSync(out, Buffer.concat([header, dir, png]));
console.log(`wrote ${out}: ${6 + 16 + png.length} bytes`);
