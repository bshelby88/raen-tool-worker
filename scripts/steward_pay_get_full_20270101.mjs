// Steward 2027-01-01: make ONE real paid GET /api/bazaar-check call and save the full JSON body.
import { readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { privateKeyToAccount } from "viem/accounts";
import { x402Client } from "@x402/core/client";
import { x402HTTPClient } from "@x402/core/http";
import { ExactEvmScheme, toClientEvmSigner } from "@x402/evm";

const target = process.argv[2] || "https://raen-tool-worker.fly.dev/api/bazaar-check?url=https://raen-tool-worker.fly.dev";
const outFile = process.argv[3] || "C:/Users/jaded/raen-steward-run/tf0101b/paid_bazaar_check_full.json";
const wallet = JSON.parse(readFileSync(`${homedir()}/.agentcash/wallet.json`, "utf8"));
const pk = wallet.privateKey.startsWith("0x") ? wallet.privateKey : `0x${wallet.privateKey}`;
const account = privateKeyToAccount(pk);
const client = new x402Client();
client.register("eip155:8453", new ExactEvmScheme(toClientEvmSigner(account)));
const http = new x402HTTPClient(client);

const first = await fetch(target, { headers: { accept: "application/json" } });
const firstBody = await first.text();
console.log("first_status", first.status);
if (first.status !== 402) { console.log(firstBody.slice(0, 500)); process.exit(1); }
const pr = http.getPaymentRequiredResponse((n) => first.headers.get(n), firstBody);
const payload = await client.createPaymentPayload(pr);
const hdr = http.encodePaymentSignatureHeader(payload);
const second = await fetch(target, { headers: { accept: "application/json", ...hdr } });
const text = await second.text();
console.log("paid_status", second.status);
const settle = second.headers.get("payment-response") ?? second.headers.get("x-payment-response");
if (settle) console.log("settlement", Buffer.from(settle, "base64").toString("utf8"));
writeFileSync(outFile, text, "utf8");
try {
  const j = JSON.parse(text);
  console.log("grade", j.grade, "pass", j.pass + "/" + j.total, "listings", (j.listings || []).length, "other_host_listings", (j.other_host_listings || []).length, "findings", (j.findings || []).map((f) => f.code).join(",") || "-");
} catch (e) {
  console.log("body not json", e.message);
}
