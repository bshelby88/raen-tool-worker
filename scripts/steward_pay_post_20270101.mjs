
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { privateKeyToAccount } from "viem/accounts";
import { x402Client } from "@x402/core/client";
import { x402HTTPClient } from "@x402/core/http";
import { ExactEvmScheme, toClientEvmSigner } from "@x402/evm";
const url = "https://raen-tool-worker.fly.dev/api/bazaar-check";
const wallet = JSON.parse(readFileSync(`${homedir()}/.agentcash/wallet.json`, "utf8"));
const pk = wallet.privateKey.startsWith("0x") ? wallet.privateKey : `0x${wallet.privateKey}`;
const account = privateKeyToAccount(pk);
const client = new x402Client();
client.register("eip155:8453", new ExactEvmScheme(toClientEvmSigner(account)));
const http = new x402HTTPClient(client);
const body = JSON.stringify({ url: "https://raen-tool-worker.fly.dev/api/x402-scan" });
const first = await fetch(url, { method: "POST", headers: { "content-type": "application/json", accept: "application/json" }, body });
const firstBody = await first.text();
console.log("first_status", first.status);
if (first.status !== 402) { console.log(firstBody.slice(0,500)); process.exit(0); }
const pr = http.getPaymentRequiredResponse((n) => first.headers.get(n), firstBody);
const payload = await client.createPaymentPayload(pr);
const hdr = http.encodePaymentSignatureHeader(payload);
const second = await fetch(url, { method: "POST", headers: { "content-type": "application/json", accept: "application/json", ...hdr }, body });
const text = await second.text();
console.log("paid_status", second.status);
const settle = second.headers.get("payment-response") ?? second.headers.get("x-payment-response");
if (settle) console.log("settlement", Buffer.from(settle, "base64").toString("utf8"));
console.log("body_head", text.slice(0, 300));
