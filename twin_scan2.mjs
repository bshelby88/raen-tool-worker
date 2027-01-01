// One-off forensics v2: find key material in RAEN/recovery that derives to the twin wallet.
// Prints ONLY file paths and match kind. Never prints any secret.
import { privateKeyToAccount, mnemonicToAccount, english } from 'viem/accounts';
import fs from 'node:fs';
import path from 'node:path';

const TWIN = '0x9b8a2786a3df7a7837ccfc4e792e9eb90a36f72f';
const ROOT = 'C:/Users/jaded/RAEN/recovery';
const MAX = 5_000_000;
const WL = new Set(english);
let scanned = 0, keys = 0;
const phrases = new Map(); // phrase -> file
const matches = [];

function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { walk(p); continue; }
    let st; try { st = fs.statSync(p); } catch { continue; }
    if (st.size > MAX) continue;
    let text; try { text = fs.readFileSync(p, 'utf8'); } catch { continue; }
    scanned++;
    for (const m of text.matchAll(/(?:0x)?([0-9a-fA-F]{64})(?![0-9a-fA-F])/g)) {
      try {
        const acct = privateKeyToAccount('0x' + m[1]);
        keys++;
        if (acct.address.toLowerCase() === TWIN) matches.push({ file: p, kind: 'private key' });
      } catch {}
    }
    const words = [...text.matchAll(/[a-z]{3,8}/g)].map(m => m[0]);
    for (let i = 0; i + 12 <= words.length; i++) {
      const w = words.slice(i, i + 12);
      if (w.every(x => WL.has(x))) {
        const phrase = w.join(' ');
        if (!phrases.has(phrase)) phrases.set(phrase, p);
      }
    }
  }
}

walk(ROOT);
let mnems = 0;
for (const [phrase, file] of phrases) {
  try {
    const acct = mnemonicToAccount(phrase);
    mnems++;
    if (acct.address.toLowerCase() === TWIN) matches.push({ file, kind: 'mnemonic idx 0' });
  } catch {}
}
console.log(JSON.stringify({ scanned_files: scanned, key_derivations: keys, candidate_phrases: phrases.size, mnemonic_derivations: mnems, matches }, null, 1));
