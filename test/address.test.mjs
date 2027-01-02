import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inspectAddress } from '../lib/address.mjs';

const USDC_BASE = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';
const CANON = '0x9b8a27e03ceba490953cda8ab1291c0e13baf72f';

test('valid checksummed address is recognized with its known label', () => {
  const r = inspectAddress(USDC_BASE);
  assert.equal(r.valid, true);
  assert.equal(r.checksummed, USDC_BASE);
  assert.equal(r.label, 'USDC (Base)');
});

test('all-lowercase input is valid but flagged for checksum', () => {
  const r = inspectAddress(USDC_BASE.toLowerCase());
  assert.equal(r.valid, true);
  assert.equal(r.checksummed, USDC_BASE);
  assert.ok(r.issues.some((i) => i.includes('checksum')));
});

test('homoglyph character is detected and invalidates the address', () => {
  const cyrillic = CANON.replace('a', '\u0430'); // Cyrillic а
  const r = inspectAddress(cyrillic);
  assert.equal(r.valid, false);
  assert.ok(r.issues.some((i) => i.includes('confusable')));
});

test('address-poisoning lookalike is flagged', () => {
  const poison = '0x9b8a' + '1'.repeat(32) + 'f72f';
  const r = inspectAddress(CANON, [poison, USDC_BASE]);
  assert.equal(r.compare.length, 2);
  assert.equal(r.compare[0].lookalike, true);
  assert.equal(r.compare[1].lookalike, false);
});

test('garbage input never throws', () => {
  for (const v of ['', '0x123', 'hello', null, undefined, '0x' + 'z'.repeat(40)]) {
    const r = inspectAddress(v);
    assert.equal(r.valid, false);
  }
});
