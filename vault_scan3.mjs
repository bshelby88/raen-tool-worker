// Vault scan: decrypt Fernet .enc files IN MEMORY, scan for the twin wallet.
// Prints file names and match kinds only - never plaintext, never keys.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { privateKeyToAccount } from 'viem/accounts';
import { mnemonicToAccount } from 'viem/accounts';

const TWIN = '0x9b8a2786a3df7a7837ccfc4e792e9eb90a36f72f';
const DIR = process.argv[2] ?? path.join(process.env.HOME, 'OneDrive', 'Documents');
const KEY_FILE = process.argv[3] ?? path.join(DIR, '.vault.key');

function fernetDecrypt(key, token) {
  if (token[0] !== 0x80) throw new Error('bad version byte');
  const signingKey = key.subarray(0, 16);
  const encKey = key.subarray(16, 32);
  const iv = token.subarray(9, 25);
  const ct = token.subarray(25, token.length - 32);
  const mac = token.subarray(token.length - 32);
  const h = crypto.createHmac('sha256', signingKey).update(token.subarray(0, token.length - 32)).digest();
  if (!crypto.timingSafeEqual(h, mac)) throw new Error('hmac mismatch');
  const d = crypto.createDecipheriv('aes-128-cbc', encKey, iv);
  return Buffer.concat([d.update(ct), d.final()]).toString('utf8');
}

const keyRaw = fs.readFileSync(KEY_FILE);
const key = Buffer.from(keyRaw.toString().trim(), 'base64url');
if (key.length !== 32) throw new Error('vault key is not 32 bytes');

const files = fs.readdirSync(DIR).filter((f) => f.endsWith('.enc'));
let ok = 0, fail = 0, hits = 0;
for (const f of files) {
  const buf = fs.readFileSync(path.join(DIR, f));
  const txt = buf.toString('latin1').trim();
  let token = buf;
  if (/^g?[A-Za-z0-9_-]{60,}={0,2}$/.test(txt) && txt.startsWith('gAAAAA')) token = Buffer.from(txt, 'base64url');
  let plain;
  try { plain = fernetDecrypt(key, token); ok++; } catch { fail++; continue; }
  const kinds = [];
  if (plain.toLowerCase().includes(TWIN.slice(2))) kinds.push('twin-address-string');
  const hex64 = plain.match(/(?<![0-9a-fA-F])[0-9a-fA-F]{64}(?![0-9a-fA-F])/g) ?? [];
  for (const h of hex64) {
    try {
      const acct = privateKeyToAccount('0x' + h);
      if (acct.address.toLowerCase() === TWIN) kinds.push('twin-private-key-derived');
    } catch {}
  }
  const words = plain.match(/(?:\b[a-z]{3,8}\b[ \t]){11,23}\b[a-z]{3,8}\b/g) ?? [];
  for (const w of words.slice(0, 50)) {
    try {
      const acct = mnemonicToAccount(w.trim().split(/\s+/).join(' '));
      if (acct.address.toLowerCase() === TWIN) kinds.push('twin-mnemonic-derived');
    } catch {}
  }
  if (kinds.length) { hits++; console.log(f, '->', kinds.join(',')); }
}
console.log(`\nfiles=${files.length} decrypted=${ok} failed=${fail} hits=${hits}`);
