// Vault scan v4: two keys, base64 key candidates, JSON field-path reporting.
// Never prints plaintext or key material - only file names and field paths.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { privateKeyToAccount } from 'viem/accounts';

const TWIN = '0x9b8a2786a3df7a7837ccfc4e792e9eb90a36f72f';
const DIR = path.join(process.env.HOME, 'OneDrive', 'Documents');
const KEYS = [
  ['onedrive', path.join(DIR, '.vault.key')],
  ['gdrive', path.join(process.env.HOME, 'RAEN', 'recovery', 'gdrive', '.vault.key')],
].filter(([, p]) => fs.existsSync(p)).map(([n, p]) => [n, Buffer.from(fs.readFileSync(p).toString().trim(), 'base64url')])
  .filter(([, k]) => k.length === 32);

function fernetDecrypt(key, token) {
  if (token[0] !== 0x80) throw new Error('version');
  const iv = token.subarray(9, 25), ct = token.subarray(25, token.length - 32), mac = token.subarray(token.length - 32);
  const h = crypto.createHmac('sha256', key.subarray(0, 16)).update(token.subarray(0, token.length - 32)).digest();
  if (!crypto.timingSafeEqual(h, mac)) throw new Error('hmac');
  const d = crypto.createDecipheriv('aes-128-cbc', key.subarray(16, 32), iv);
  return Buffer.concat([d.update(ct), d.final()]).toString('utf8');
}

function tokenFrom(buf) {
  const txt = buf.toString('latin1').trim();
  if (txt.startsWith('gAAAAA') && /^[A-Za-z0-9_+/=-]+$/.test(txt)) return Buffer.from(txt, 'base64');
  return buf;
}

function addrsIn(v) {
  const kinds = [];
  const s = String(v);
  if (s.toLowerCase().includes(TWIN.slice(2))) kinds.push('addr-string');
  for (const h of s.match(/(?<![0-9a-fA-F])[0-9a-fA-F]{64}(?![0-9a-fA-F])/g) ?? []) {
    try { if (privateKeyToAccount('0x' + h).address.toLowerCase() === TWIN) kinds.push('privkey'); } catch {}
  }
  for (const b of s.match(/[A-Za-z0-9+/_-]{43,44}={0,2}/g) ?? []) {
    try {
      const raw = Buffer.from(b, 'base64url');
      if (raw.length === 32) {
        try { if (privateKeyToAccount('0x' + raw.toString('hex')).address.toLowerCase() === TWIN) kinds.push('b64-privkey'); } catch {}
      }
    } catch {}
  }
  return kinds;
}

function walk(obj, p, out) {
  if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) walk(v, `${p}.${k}`, out);
  } else if (typeof obj === 'string' || typeof obj === 'number') {
    const kinds = addrsIn(obj);
    if (kinds.length) out.push(`${p} [${kinds.join(',')}]`);
  }
}

let ok = 0, fail = 0, twinPaths = 0, keyHits = 0;
for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith('.enc'))) {
  const buf = fs.readFileSync(path.join(DIR, f));
  let plain = null, usedKey = null;
  for (const [kname, k] of KEYS) {
    try { plain = fernetDecrypt(k, tokenFrom(buf)); usedKey = kname; break; } catch {}
  }
  if (plain === null) { fail++; continue; }
  ok++;
  let parsed = null;
  try { parsed = JSON.parse(plain); } catch {}
  const paths = [];
  if (parsed !== null) walk(parsed, '$', paths);
  else {
    plain.split(/\r?\n/).forEach((line, i) => {
      const kinds = addrsIn(line);
      if (kinds.length) {
        const label = line.replace(TWIN, '<TWIN>').replace(/[0-9a-fA-F]{64}/g, '<HEX64>').replace(/[A-Za-z0-9+/_-]{30,}/g, '<VAL>').slice(0, 60);
        paths.push(`line${i + 1}: ${label} [${kinds.join(',')}]`);
      }
    });
  }
  if (paths.length) {
    twinPaths += paths.length;
    if (paths.some((p) => p.includes('privkey'))) keyHits++;
    console.log(`\n${f} (key=${usedKey}):`);
    for (const p of paths.slice(0, 10)) console.log('  ', p);
  }
}
console.log(`\nfiles=126 decrypted=${ok} failed=${fail} twinPaths=${twinPaths} filesWithKeyCandidates=${keyHits}`);
