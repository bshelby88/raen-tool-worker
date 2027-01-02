// Paid probe: makes one x402 v2 payment to a paid worker route with the
// standard @x402/core + @x402/evm client, so the payment payload carries
// resource, accepted and extensions (bazaar) exactly as a conforming agent
// would. The worker settles it through the CDP facilitator.
//
// Usage: node scripts/pay-probe.mjs <url>
// Wallet: $AGENTCASH_WALLET or ~/.agentcash/wallet.json (never printed).
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { privateKeyToAccount } from 'viem/accounts';
import { x402Client } from '@x402/core/client';
import { x402HTTPClient } from '@x402/core/http';
import { ExactEvmScheme, toClientEvmSigner } from '@x402/evm';

const url = process.argv[2];
if (!url) {
  console.error('usage: node scripts/pay-probe.mjs <url>');
  process.exit(2);
}

const walletPath = process.env.AGENTCASH_WALLET ?? `${homedir()}/.agentcash/wallet.json`;
const wallet = JSON.parse(readFileSync(walletPath, 'utf8'));
const pk = wallet.privateKey.startsWith('0x') ? wallet.privateKey : `0x${wallet.privateKey}`;
const account = privateKeyToAccount(pk);
const client = new x402Client();
client.register('eip155:8453', new ExactEvmScheme(toClientEvmSigner(account)));
const http = new x402HTTPClient(client);

const first = await fetch(url, { headers: { accept: 'application/json' } });
const firstBody = await first.text();
console.log('first_status', first.status, 'payer', account.address);
if (first.status !== 402) {
  console.log(firstBody.slice(0, 1200));
  process.exit(0);
}

const paymentRequired = http.getPaymentRequiredResponse((name) => first.headers.get(name), firstBody);
const paymentPayload = await client.createPaymentPayload(paymentRequired);
console.log('payload_keys', Object.keys(paymentPayload).join(','));
console.log('payload_extensions', Object.keys(paymentPayload.extensions ?? {}).join(','));
console.log('payload_resource', paymentPayload.resource?.url ?? null);
console.log('payload_accepted_network', paymentPayload.accepted?.network ?? null);
console.log('payload_amount', paymentPayload.accepted?.amount ?? null);

const payHeaders = http.encodePaymentSignatureHeader(paymentPayload);
const second = await fetch(url, { headers: { accept: 'application/json', ...payHeaders } });
const text = await second.text();
console.log('paid_status', second.status);
const settle = second.headers.get('payment-response') ?? second.headers.get('x-payment-response');
if (settle) console.log('settlement', Buffer.from(settle, 'base64').toString('utf8'));
console.log('body', text.slice(0, 1500));
