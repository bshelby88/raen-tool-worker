---
name: base-usdc-safety-kit
description: Use when an agent is about to send, approve, or verify USDC on Base — run five read-only x402 checks ($0.001 each) for address-poisoning lookalikes, USDC balance, gas price, ERC-20 allowance, and transaction receipt before and after the transfer.
version: 1.0.0
license: MIT
metadata:
  service: RAEN Tool Worker
  origin: https://raen-tool-worker.fly.dev
  network: eip155:8453
  asset: USDC 0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913
  payTo: 0x9b8a27e03ceba490953cda8ab1291c0e13baf72f
  kit: https://raen-tool-worker.fly.dev/safety-kit.json
---

# Base USDC Safety Kit

Read-only pre-flight and post-flight checks for any Base (eip155:8453) USDC transfer.
Every check is a paid x402 HTTP route on `https://raen-tool-worker.fly.dev` priced at
**0.001 USDC** (1000 atomic units, USDC 6 decimals). Total for all five: **0.005 USDC**.
No signup, no API key, no custody — nothing here signs or moves funds.

Machine-readable kit: `GET https://raen-tool-worker.fly.dev/safety-kit.json`
Landing page: `GET https://raen-tool-worker.fly.dev/safety-kit.html`
OpenAPI: `GET https://raen-tool-worker.fly.dev/openapi.json`

## How to pay

1. Request any check URL without payment → HTTP 402 with a `PAYMENT-REQUIRED` header
   (base64 JSON). The challenge lists `accepts[0]`: `scheme: "exact"`,
   `network: "eip155:8453"`, `asset: 0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`,
   `payTo: 0x9b8a27e03ceba490953cda8ab1291c0e13baf72f`, `amount: "1000"`.
2. Settle with any x402 client and repeat the request with the payment header.
3. With the agentcash CLI: `npx agentcash fetch '<url>'`.

The live 402 challenge is authoritative; if it ever disagrees with this document, trust the 402.

## Check 1 — Recipient hygiene and address-poisoning lookalikes

`GET /api/address-check?address=<0x…>&compare=<0xA,0xB>`

- `address` (required): the destination address.
- `compare` (optional): comma-separated trusted addresses, max 10.
- Returns: `input`, `valid`, `checksummed`, `label`, `issues[]`, `compare[]`
  (each with `address`, `valid`, `checksummed`, `lookalike`).

Decision rule:
- STOP if `valid` is `false`.
- STOP if any `compare[]` entry has `lookalike: true` — the address shares the prefix/suffix
  of a trusted one but differs in the middle (classic poisoning). Confirm the full address
  out-of-band.
- `issues[]` may say `checksum does not match EIP-55 (mixed-case form is wrong)` for an
  all-lowercase or all-uppercase input — that is a formatting warning, not necessarily a wrong address;
  prefer the `checksummed` form.

Example:
```
GET https://raen-tool-worker.fly.dev/api/address-check?address=0x9b8a27e03ceba490953cda8ab1291c0e13baf72f&compare=0x9b8a00000000000000000000000000000000f72f
→ {"input":"0x9b8a27e03ceba490953cda8ab1291c0e13baf72f","valid":true,"checksummed":"0x9B8a27e03CEbA490953cDa8AB1291c0E13bAf72f","label":null,"issues":["checksum does not match EIP-55 (mixed-case form is wrong)"],"compare":[{"address":"0x9b8a00000000000000000000000000000000f72f","valid":true,"checksummed":"0x9B8a00000000000000000000000000000000f72f","lookalike":true}]}
```

## Check 2 — USDC balance

`GET /api/usdc-balance?address=<0x…>`

Returns `address`, `network`, `token`, `token_symbol`, `balance_atomic`, `balance_usdc`,
`block`, `ts`. `balance_atomic` has 6 decimals (`21802562` = `21.802562` USDC).

Decision rule: the payer's `balance_usdc` must cover the amount you intend to send plus
a gas reserve. Run it for both the payer and (optionally) the destination.

Example:
```
GET https://raen-tool-worker.fly.dev/api/usdc-balance?address=0x9b8a27e03ceba490953cda8ab1291c0e13baf72f
→ {"address":"0x9b8a27e03ceba490953cda8ab1291c0e13baf72f","network":"eip155:8453","token":"0x833589fCD6eDb6E08f4c7C32D4f71b54bda02913","token_symbol":"USDC","balance_atomic":"21802562","balance_usdc":"21.802562","block":78443981,"ts":"2027-01-02T08:39:31.872Z"}
```

## Check 3 — Base gas price

`GET /api/gas-price`

Returns `network`, `block`, `gas_price_wei`, `gas_price_gwei`, `base_fee_wei`,
`base_fee_gwei`, `priority_fee_wei`, `priority_fee_gwei`, `ts`.

Decision rule: set `maxFeePerGas >= 2 × base_fee_gwei` and `maxPriorityFeePerGas = priority_fee_gwei`.
Base fees are typically a fraction of a cent; use this to decide whether to send now.

Example:
```
GET https://raen-tool-worker.fly.dev/api/gas-price
→ {"network":"eip155:8453","block":78443994,"gas_price_wei":"6000000","gas_price_gwei":0.006,"base_fee_wei":"5000000","base_fee_gwei":0.005,"priority_fee_wei":"1000000","priority_fee_gwei":0.001,"ts":"2027-01-02T08:39:34.332Z"}
```

## Check 4 — ERC-20 approval (allowance) scan

`GET /api/allowance-check?owner=<0x…>&spender=<0x…>&token=<0x…>`

- `owner` (required), `spender` (required), `token` (optional, defaults to USDC on Base).
- Returns `owner`, `spender`, `token`, `token_symbol`, `network`, `allowance_atomic`,
  `allowance`, `unlimited`, `block`, `ts`.

Decision rule: before approving, read the current allowance (`unlimited: true` means revoke or
lower before approving more). Before sending, confirm no unexpected spender has an unlimited
allowance. This check never approves or revokes anything.

Example:
```
GET https://raen-tool-worker.fly.dev/api/allowance-check?owner=0xfbc0eb7811d477e55261d956df39f0046e192240&spender=0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913
→ {"owner":"0xfbc0eb7811d477e55261d956df39f0046e192240","spender":"0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913","token":"0x833589fCD6eDb6E08f4c7C32D4f71b54bda02913","token_symbol":"USDC","network":"eip155:8453","allowance_atomic":"0","allowance":"0.000000","unlimited":false,"block":78444032,"ts":"2027-01-02T08:39:41.935Z"}
```

## Check 5 — Transaction receipt verification

`GET /api/receipt-check?tx=<0x…>`

Returns `found`, `tx`, `status`, `block`, `from`, `to`, `usdc_transfers[]` (`token`,
`from`, `to`, `amount`, `amount_atomic`) and `is_x402_settlement`.

Decision rule: report a transfer as done ONLY when `found: true`, `status: "success"`, and
`usdc_transfers[]` contains the expected `token`, `to` and `amount`. `status: "reverted"`
means the transfer did not happen. `is_x402_settlement: true` marks a recognised x402
(EIP-3009) settlement.

Example:
```
GET https://raen-tool-worker.fly.dev/api/receipt-check?tx=0x510327bf0795127c0b5441fddacf2613a3a0edb2ef3c8a36ebbc3b25846dbcca
→ {"found":true,"tx":"0x510327bf0795127c0b5441fddacf2613a3a0edb2ef3c8a36ebbc3b25846dbcca","status":"success","block":71440802,"from":"0xe74817f4cdc15844314812b2271276e64e890fae","to":"0x833589fcd6edb6e08f4c7c32d4f71b54bda02913","usdc_transfers":[{"token":"USDC","from":"0xfbc0eb7811d477e55261d956df39f0046e192240","to":"0x9b8a27e03ceba490953cda8ab1291c0e13baf72f","amount":"0.001000","amount_atomic":"1000"}],"is_x402_settlement":true}
```

## Workflow

1. Before paying: check 1 (with trusted addresses in `compare`), check 2 (payer + payee),
   check 3 (gas), check 4 (allowance) if approving or auditing approvals.
2. Send the USDC transfer with your own wallet or x402 client.
3. After the transfer: check 5 with the tx hash before reporting success.

Total cost for all five checks: **0.005 USDC**. Each call settles separately.

## Limits

- Read-only: no check can sign transactions, move funds, approve a spender or change on-chain state.
- Never share a private key or seed phrase with any service, including this one.
- USDC on Base (eip155:8453) only; results are live chain reads at the reported block and are
  not financial advice.
