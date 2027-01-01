// Verify an x402 settlement on Base: decode USDC Transfer logs from a tx receipt.
const BASE_RPC = process.env.BASE_RPC_URL ?? 'https://base.publicnode.com';
export const USDC_BASE = '0x833589fCD6eDb6E08f4c7C32D4f71b54bda02913';
const TRANSFER_TOPIC = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';

async function rpc(method, params) {
  const res = await fetch(BASE_RPC, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });
  const j = await res.json();
  if (j.error) throw new Error(j.error.message);
  return j.result;
}

export async function verifyReceipt(txHash) {
  if (!/^0x[0-9a-fA-F]{64}$/.test(txHash)) {
    return { valid_format: false, hint: 'tx must be 0x + 64 hex chars' };
  }
  const r = await rpc('eth_getTransactionReceipt', [txHash]);
  if (!r) return { found: false, tx: txHash, hint: 'No receipt yet: unknown tx or still pending.' };
  const transfers = [];
  for (const log of r.logs ?? []) {
    if ((log.address ?? '').toLowerCase() !== USDC_BASE.toLowerCase()) continue;
    if ((log.topics?.[0] ?? '').toLowerCase() !== TRANSFER_TOPIC) continue;
    const from = '0x' + log.topics[1].slice(26);
    const to = '0x' + log.topics[2].slice(26);
    const raw = BigInt(log.data);
    transfers.push({
      token: 'USDC',
      from,
      to,
      amount: (Number(raw) / 1e6).toFixed(6),
      amount_atomic: raw.toString(),
    });
  }
  return {
    found: true,
    tx: txHash,
    status: r.status === '0x1' ? 'success' : 'reverted',
    block: Number.parseInt(r.blockNumber, 16),
    from: r.from,
    to: r.to,
    usdc_transfers: transfers,
    is_x402_settlement: transfers.length > 0,
  };
}
