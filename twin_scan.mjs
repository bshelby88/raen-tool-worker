// One-off forensics: find key material in RAEN/recovery that derives to the twin wallet.
// Prints ONLY file paths and match kind. Never prints any secret.
import { privateKeyToAccount, mnemonicToAccount } from 'viem/accounts';
import fs from 'node:fs';
import path from 'node:path';

const TWIN = '0x9b8a2786a3df7a7837ccfc4e792e9eb90a36f72f';
const ROOT = 'C:/Users/jaded/RAEN/recovery';
const MAX = 5_000_000;
let scanned = 0, keys = 0, mnems = 0;
const matches = [];

function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { walk(p); continue; }
    let st; try { st = fs.statSync(p); } catch { continue; }
    if (st.size > MAX) continue;
    let text; try { text = fs.readFileSync(p, 'utf8'); } catch { continue; }
    scanned++;
    // raw 64-hex private keys
    for (const m of text.matchAll(/(?:0x)?([0-9a-fA-F]{64})(?![0-9a-fA-F])/g)) {
      const hex = m[1];
      if (!/^[0-9a-fA-F]{64}$/.test(hex)) continue;
      try {
        const acct = privateKeyToAccount('0x' + hex);
        keys++;
        if (acct.address.toLowerCase() === TWIN) matches.push({ file: p, kind: 'private key' });
      } catch {}
    }
    // sliding 12-word windows, checksum-validated by viem
    const words = [...text.matchAll(/[a-z]{3,8}/g)].map(m => m[0]);
    for (let i = 0; i + 12 <= words.length; i++) {
      const phrase = words.slice(i, i + 12).join(' ');
      try {
        for (let idx = 0; idx < 10; idx++) {
          const acct = mnemonicToAccount(phrase, { addressIndex: idx });
          mnems++;
          if (acct.address.toLowerCase() === TWIN) matches.push({ file: p, kind: `mnemonic idx ${idx}` });
        }
      } catch {}
    }
  }
}

walk(ROOT);
console.log(JSON.stringify({ scanned_files: scanned, key_derivations: keys, mnemonic_derivations: mnems, matches }, null, 1));
