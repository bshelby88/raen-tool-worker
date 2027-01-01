import { isAddress, getAddress } from 'viem';

const KNOWN_TOKENS = {
  '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913': 'USDC (Base)',
  '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48': 'USDC (Ethereum)',
  '0x4200000000000000000000000000000000000006': 'WETH (Base)',
};

// Characters that render like hex but are not ASCII hex (homoglyphs, fullwidth, invisible).
const CONFUSABLES = new Set(['а', 'е', 'о', 'с', 'р', 'х', 'і', 'ј', 'ѕ', 'ԁ', 'ɡ', '０', '１', '２', '３', '４', '５', '６', '７', '８', '９', 'ａ', 'ｂ', 'ｃ', 'ｄ', 'ｅ', 'ｆ']);

export function inspectAddress(input, compares = []) {
  const raw = String(input ?? '').trim();
  const out = { input: raw, valid: false, checksummed: null, label: null, issues: [], compare: [] };

  const body = raw.startsWith('0x') || raw.startsWith('0X') ? raw.slice(2) : raw;
  const nonAscii = [...body].filter((c) => !/[0-9a-fA-F]/.test(c));
  if (nonAscii.length) {
    out.issues.push(...nonAscii.map((c) => CONFUSABLES.has(c.toLowerCase())
      ? `confusable character ${JSON.stringify(c)} looks like hex but is not ASCII`
      : `non-hex character ${JSON.stringify(c)}`));
  }
  const zeroWidth = [...raw].filter((c) => ['\u200b', '\u200c', '\u200d', '\ufeff', '\u2060'].includes(c));
  if (zeroWidth.length) out.issues.push(`${zeroWidth.length} zero-width/invisible character(s)`);

  if (isAddress(raw, { strict: false })) {
    out.valid = true;
    out.checksummed = getAddress(raw.toLowerCase());
    out.label = KNOWN_TOKENS[raw.toLowerCase()] ?? null;
    if (raw !== out.checksummed && /[a-fA-F]/.test(body)) {
      out.issues.push('checksum does not match EIP-55 (mixed-case form is wrong)');
    }
  } else {
    out.issues.push('not a valid 20-byte EVM address');
  }

  for (const c of compares) {
    const entry = { address: String(c).trim(), valid: false, checksummed: null, lookalike: false };
    if (isAddress(entry.address, { strict: false })) {
      entry.valid = true;
      entry.checksummed = getAddress(entry.address.toLowerCase());
      if (out.valid) {
        const a = out.checksummed.toLowerCase();
        const b = entry.checksummed.toLowerCase();
        entry.lookalike = a !== b && a.slice(0, 6) === b.slice(0, 6) && a.slice(-4) === b.slice(-4);
      }
    }
    out.compare.push(entry);
  }
  return out;
}
