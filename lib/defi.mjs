// Read-only Base mainnet lookups for the paid utility routes:
// USDC balance, ERC-20 allowance (approval) check and gas price.
// Plain JSON-RPC only; no signing, no keys.
import { NETWORK, USDC_BASE } from './catalog.mjs';

const BASE_RPC = process.env.BASE_RPC_URL ?? 'https://base.publicnode.com';
const BALANCE_OF = '0x70a08231'; // balanceOf(address)
const ALLOWANCE = '0xdd62ed3e'; // allowance(address,address)
const ADDR_RE = /^0x[0-9a-fA-F]{40}$/;
const UNLIMITED_THRESHOLD = 1n << 255n;

async function rpc(method, params) {
  const res = await fetch(BASE_RPC, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });
  if (!res.ok) throw new Error(`RPC HTTP ${res.status}`);
  const j = await res.json();
  if (j.error) throw new Error(j.error.message);
  return j.result;
}

const padAddress = (addr) => addr.toLowerCase().replace(/^0x/, '').padStart(64, '0');
const hexToBigInt = (hex) => BigInt(hex && hex !== '0x' ? hex : '0x0');
const toUsdc = (atomic) => (Number(atomic) / 1e6).toFixed(6);
const toGwei = (wei) => Math.round(Number(wei) / 1e6) / 1000; // wei -> gwei, 3 decimals

export function isEvmAddress(value) {
  return typeof value === 'string' && ADDR_RE.test(value);
}

/**
 * USDC on Base balance for one address.
 */
export async function usdcBalance(address) {
  if (!isEvmAddress(address)) {
    return {
      error: 'INVALID_ADDRESS',
      hint: 'address must be 0x + 40 hex chars',
      address: address ?? null,
    };
  }
  const [raw, blockHex] = await Promise.all([
    rpc('eth_call', [{ to: USDC_BASE, data: BALANCE_OF + padAddress(address) }, 'latest']),
    rpc('eth_blockNumber', []),
  ]);
  const atomic = hexToBigInt(raw);
  return {
    address,
    network: NETWORK,
    token: USDC_BASE,
    token_symbol: 'USDC',
    balance_atomic: atomic.toString(),
    balance_usdc: toUsdc(atomic),
    block: Number.parseInt(blockHex, 16),
    ts: new Date().toISOString(),
  };
}

/**
 * ERC-20 allowance(owner, spender) on Base. Defaults to USDC.
 */
export async function allowanceCheck(owner, spender, token) {
  const bad = [];
  if (!isEvmAddress(owner)) bad.push('owner');
  if (!isEvmAddress(spender)) bad.push('spender');
  const tokenAddr = token ?? USDC_BASE;
  if (!isEvmAddress(tokenAddr)) bad.push('token');
  if (bad.length > 0) {
    return {
      error: 'INVALID_ADDRESS',
      hint: 'owner, spender and token must be 0x + 40 hex chars',
      invalid: bad,
    };
  }
  const [raw, blockHex] = await Promise.all([
    rpc('eth_call', [{ to: tokenAddr, data: ALLOWANCE + padAddress(owner) + padAddress(spender) }, 'latest']),
    rpc('eth_blockNumber', []),
  ]);
  const atomic = hexToBigInt(raw);
  const isUsdc = tokenAddr.toLowerCase() === USDC_BASE.toLowerCase();
  return {
    owner,
    spender,
    token: tokenAddr,
    token_symbol: isUsdc ? 'USDC' : 'ERC20',
    network: NETWORK,
    allowance_atomic: atomic.toString(),
    allowance: isUsdc ? toUsdc(atomic) : atomic.toString(),
    unlimited: atomic >= UNLIMITED_THRESHOLD,
    block: Number.parseInt(blockHex, 16),
    ts: new Date().toISOString(),
  };
}

/**
 * Current Base gas price and the latest block's base fee.
 */
export async function gasPrice() {
  const [gasHex, block] = await Promise.all([
    rpc('eth_gasPrice', []),
    rpc('eth_getBlockByNumber', ['latest', false]),
  ]);
  const gas = hexToBigInt(gasHex);
  const base = hexToBigInt(block?.baseFeePerGas);
  const priority = gas > base ? gas - base : 0n;
  return {
    network: NETWORK,
    block: block ? Number.parseInt(block.number, 16) : null,
    gas_price_wei: gas.toString(),
    gas_price_gwei: toGwei(gas),
    base_fee_wei: base.toString(),
    base_fee_gwei: toGwei(base),
    priority_fee_wei: priority.toString(),
    priority_fee_gwei: toGwei(priority),
    ts: new Date().toISOString(),
  };
}
