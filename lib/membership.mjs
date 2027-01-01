// Membership check: does an address hold a RAEN membership NFT (Royal Ruby)?
// The Royal Ruby contracts revert on every standard onchain call (balanceOf,
// ownerOf, name), so holdings are read from the OpenSea API instead.
const OPENSEA_API = 'https://api.opensea.io/api/v2';
const CHAIN = 'base';

export const MEMBERSHIP = [
  { contract: '0xf582ac875d3e19e3adec7eb7548fe89b3b77cb6b', name: 'Royal Ruby (Base) #1' },
  { contract: '0xc771263915cbe17d0f2835319347de279532e253', name: 'Royal Ruby (Base) #2' },
];

export async function checkMembership(address) {
  if (!/^0x[0-9a-fA-F]{40}$/.test(address ?? '')) {
    return { valid_address: false, hint: 'address must be 0x + 40 hex chars' };
  }
  const key = process.env.OPENSEA_API_KEY;
  if (!key) return { error: 'membership lookup not configured', code: 'NO_API_KEY' };
  const byContract = new Map(MEMBERSHIP.map((m) => [m.contract.toLowerCase(), 0]));
  let cursor = null;
  let pages = 0;
  do {
    const u = new URL(`${OPENSEA_API}/chain/${CHAIN}/account/${address}/nfts`);
    u.searchParams.set('limit', '200');
    if (cursor) u.searchParams.set('next', cursor);
    const res = await fetch(u, { headers: { 'x-api-key': key } });
    if (!res.ok) return { error: `opensea api ${res.status}`, code: 'UPSTREAM' };
    const j = await res.json();
    for (const n of j.nfts ?? []) {
      const c = (n.contract ?? '').toLowerCase();
      if (byContract.has(c)) byContract.set(c, byContract.get(c) + 1);
    }
    cursor = j.next ?? null;
    pages++;
  } while (cursor && pages < 5);
  const balances = MEMBERSHIP.map((m) => ({ collection: m.name, contract: m.contract, balance: byContract.get(m.contract.toLowerCase()) ?? 0 }));
  const total = balances.reduce((s, b) => s + b.balance, 0);
  return {
    address,
    holds_membership: total > 0,
    total_nfts: total,
    balances,
    perks: total > 0
      ? ['Listed in the RAEN member directory', 'Priority on RAEN managed-discovery setups']
      : ['Buy a Royal Ruby NFT on OpenSea to join'],
  };
}
