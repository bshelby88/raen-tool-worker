// Optional EVM facilitator override.
//
// @agentcash/router hardcodes the EVM x402 facilitator to Coinbase's default
// (@coinbase/x402, which needs CDP_API_KEY_ID/CDP_API_KEY_SECRET). When
// X402_FACILITATOR_URL is set (e.g. on Fly, where the RAEN facilitator is
// hosted at https://raen-facilitator.fly.dev/facilitator), redirect the
// dynamic `import("@coinbase/x402")` made by the router's createX402Server
// to the shim in ./raen-facilitator-shim.mjs.
import module from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const overrideUrl = (process.env.X402_FACILITATOR_URL || "").trim();
if (overrideUrl) {
  const shimUrl = pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), "raen-facilitator-shim.mjs")).href;
  if (typeof module.registerHooks === "function") {
    module.registerHooks({
      resolve(specifier, context, nextResolve) {
        if (specifier === "@coinbase/x402") {
          return { url: shimUrl, shortCircuit: true };
        }
        return nextResolve(specifier, context);
      },
    });
    console.log(`[router] EVM x402 facilitator overridden -> ${overrideUrl}`);
  } else {
    console.error("[router] module.registerHooks unavailable; cannot override EVM facilitator");
  }
}
