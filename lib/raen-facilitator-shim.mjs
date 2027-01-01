// Drop-in replacement for @coinbase/x402's `facilitator` config: points the
// x402 HTTPFacilitatorClient at the RAEN facilitator (no CDP credentials).
const url = (process.env.X402_FACILITATOR_URL || "https://raen-facilitator.fly.dev/facilitator").replace(/\/+$/, "");

const createAuthHeaders = async () => ({ verify: {}, settle: {}, supported: {}, list: {} });

export const facilitator = { url, createAuthHeaders };

export function createFacilitatorConfig() {
  return { url, createAuthHeaders };
}

export async function createAuthHeader() {
  return "";
}

export function createCdpAuthHeaders() {
  return createAuthHeaders;
}

export function createCorrelationHeader() {
  return "sdk_language=typescript,source=raen-tool-worker";
}

export default { facilitator, createFacilitatorConfig, createAuthHeader, createCdpAuthHeaders, createCorrelationHeader };
