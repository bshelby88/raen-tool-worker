# x402 Correctness Index (probe run)

Probed **270** Base-USDC endpoints: the 250-endpoint busiest-host sample plus every endpoint the Correctness Bureau emailed (rows with `source: warm-lead`). Unpaid probe of the live 402 compared against the offer advertised in the x402 Bazaar directory.

## Grades

| Grade | Meaning | Count |
|---|---|---|
| A | clean: well-formed 402, USDC on Base, advertised terms honored | 222 |
| B | works, with warnings (unit / latency) | 0 |
| C | broken or misleading 402 | 31 |
| F | dead: no 402 at all | 17 |

## Defect histogram

| Code | Endpoints |
|---|---|
| PRICE_DRIFT | 25 |
| DEAD | 17 |
| PAYEE_MISMATCH | 6 |
| SLOW | 1 |

## Every probed endpoint

| Grade | HTTP | ms | Method | Defects | Endpoint | Advertised | Live (Base option) | Probed (UTC) |
|---|---|---|---|---|---|---|---|---|
| A | 402 | 443 | GET | clean | keyring-agent.blockchhub.link/api/send-token | 50000 -> 0x17cd53C0... | 50000 -> 0x17cd53C0... (eip155:8453) | 2026-12-30T23:32:13.042Z |
| A | 402 | 1596 | POST | clean | console.ax1.vc/api/dashboard/q-verdict/resource | 20000 -> 0x7284D41b... | 20000 -> 0x7284D41b... (eip155:8453) | 2026-12-30T23:32:13.686Z |
| A | 402 | 677 | POST | clean | ax1-new.vercel.app/api/dashboard/q-verdict/resource | 20000 -> 0x7284D41b... | 20000 -> 0x7284D41b... (eip155:8453) | 2026-12-30T23:32:15.493Z |
| C | 402 | 626 | POST | PRICE_DRIFT | x402.clashofcoins.com/shop/x402/buy | 20000 -> 0x8b29DABD... | 18000000 -> 0x8b29DABD... (eip155:8453) | 2026-12-30T23:32:16.371Z |
| A | 402 | 240 | GET | clean | api.onesource.io/api/chain/erc20-balance | 3000 -> 0x52E29e0d... | 3000 -> 0x52E29e0d... (eip155:8453) | 2026-12-30T23:32:17.198Z |
| A | 402 | 519 | GET | clean | x402.tbs-digital.com/weather/current | 2000 -> 0xd6fCE152... | 2000 -> 0xd6fCE152... (eip155:8453) | 2026-12-30T23:32:17.640Z |
| A | 402 | 214 | GET | clean | blockrun.ai/api/v1/chat/completions | 2000 -> 0xe9030014... | 2000 -> 0xe9030014... (eip155:8453) | 2026-12-30T23:32:18.361Z |
| A | 402 | 593 | POST | clean | api.exa.ai/search | 7000 -> 0x6d6E695b... | 7000 -> 0x6d6E695b... (eip155:8453) | 2026-12-30T23:32:18.777Z |
| A | 402 | 487 | GET | clean | tick.hugen.tokyo/tick/latest | 5000 -> 0x29322Ea7... | 5000 -> 0x29322Ea7... (eip155:8453) | 2026-12-30T23:32:19.572Z |
| A | 402 | 386 | POST | clean | stableenrich.dev/api/exa/search | 10000 -> 0x325bdF6F... | 10000 -> 0x325bdF6F... (eip155:8453) | 2026-12-30T23:32:20.260Z |
| A | 402 | 445 | GET | clean | www.api-xpay.com/x402/ping | 5000 -> 0x589a2314... | 5000 -> 0x589a2314... (eip155:8453) | 2026-12-30T23:32:20.847Z |
| A | 402 | 216 | GET | clean | agent-data-tools.revmesh2074.workers.dev/weather/forecast | 2000 -> 0x6293ded2... | 2000 -> 0x6293ded2... (eip155:8453) | 2026-12-30T23:32:21.493Z |
| A | 402 | 247 | POST | clean | win.oneshotagent.com/v1/tools/search | 1000 -> 0x9fb365E4... | 1000 -> 0x9fb365E4... (eip155:8453) | 2026-12-30T23:32:21.911Z |
| A | 402 | 513 | POST | clean | api.loyalspark.online/x402-gateway/recipient-mcp-tools/prepare_loyalty_token_tra | 5000 -> 0x40a8CdD6... | 5000 -> 0x40a8CdD6... (eip155:8453) | 2026-12-30T23:32:22.359Z |
| A | 402 | 605 | POST | clean | x402.telnyx.com/v1/chat/completions/_t/deepseek-v4.1-flash | 2000 -> 0x19a78B27... | 2000 -> 0x19a78B27... (eip155:8453) | 2026-12-30T23:32:23.074Z |
| A | 402 | 234 | GET | clean | api.nansen.ai/api/v1/tgm/who-bought-sold | 10000 -> 0x93053f1e... | 10000 -> 0x93053f1e... (eip155:8453) | 2026-12-30T23:32:23.881Z |
| A | 402 | 352 | GET | clean | api.agents-trust.com/recommend | 10000 -> 0x96368628... | 10000 -> 0x96368628... (eip155:8453) | 2026-12-30T23:32:24.316Z |
| A | 402 | 305 | GET | clean | www.blockchainiq.co/api/x402/v1/brief | 10000 -> 0x617dA938... | 10000 -> 0x617dA938... (eip155:8453) | 2026-12-30T23:32:24.869Z |
| A | 402 | 496 | GET | clean | crypto.apitoll.cloud/v1/crypto/price | 1000 -> 0x3dA40A9a... | 1000 -> 0x3dA40A9a... (eip155:8453) | 2026-12-30T23:32:25.376Z |
| A | 402 | 1098 | POST | clean | agent.pocket.network/v1/agentsearch-web-search-v1 | 5000 -> 0xF732ea49... | 5000 -> 0xF732ea49... (eip155:8453) | 2026-12-30T23:32:26.073Z |
| F | 200 | 472 | GET | DEAD | kari.mayim-mayim.com/api/bazaar/omikuji | 10000 -> 0x788b4ca1... | http 200 | 2026-12-30T23:32:27.372Z |
| C | 402 | 346 | GET | PAYEE_MISMATCH | skycast.clawca.sh/weather | 1000 -> 0x9acfDC5A... | 1000 -> 0xc8b2e906... (eip155:8453) | 2026-12-30T23:32:28.044Z |
| A | 402 | 515 | GET | clean | api.bitrefill.com/x402/gift-cards/search | 2000 -> 0x480CD46E... | 2000 -> 0x480CD46E... (eip155:8453) | 2026-12-30T23:32:28.591Z |
| A | 402 | 184 | GET | clean | agi.apify.com/protocols/x402/prepaid-tokens | 1000000 -> 0x4aAbE17C... | 1000000 -> 0x4aAbE17C... (eip155:8453) | 2026-12-30T23:32:29.307Z |
| A | 402 | 183 | GET | clean | x402tap.com/api/weather | 10000 -> 0xB810B599... | 10000 -> 0xB810B599... (eip155:8453) | 2026-12-30T23:32:29.691Z |
| A | 402 | 288 | GET | clean | cloud.trycorpus.ai/v1/spot/export/history | 3000000 -> 0x4DfBc274... | 3000000 -> 0x4DfBc274... (eip155:8453) | 2026-12-30T23:32:30.075Z |
| A | 402 | 104 | GET | clean | pro-api.coingecko.com/api/v3/x402/onchain/search/pools | 5000 -> 0x110cdBba... | 5000 -> 0x110cdBba... (eip155:8453) | 2026-12-30T23:32:30.594Z |
| A | 402 | 549 | GET | clean | x402.ottoai.services/crypto-news | 1000 -> 0x0E84dDEd... | 1000 -> 0x0E84dDEd... (eip155:8453) | 2026-12-30T23:32:30.900Z |
| C | 402 | 459 | POST | PRICE_DRIFT | cheaptokens.ai/api/buy | 1000000 -> 0x213c8d74... | 5000000 -> 0x213c8d74... (eip155:8453) | 2026-12-30T23:32:31.650Z |
| A | 402 | 399 | GET | clean | laso.finance/auth | 1000 -> 0x3291e96b... | 1000 -> 0x3291e96b... (eip155:8453) | 2026-12-30T23:32:32.324Z |
| A | 402 | 111 | GET | clean | api.oblique.markets/api/v1/paid/time | 10000 -> 0x97000759... | 10000 -> 0x97000759... (eip155:8453) | 2026-12-30T23:32:32.924Z |
| A | 402 | 143 | GET | clean | x402-factory.com/v1/ping | 1000 -> 0xCc42Ed39... | 1000 -> 0xCc42Ed39... (eip155:8453) | 2026-12-30T23:32:33.236Z |
| A | 402 | 556 | GET | clean | web.cyberwarex.com/fetch | 1000 -> 0x058D0Cc5... | 1000 -> 0x058D0Cc5... (eip155:8453) | 2026-12-30T23:32:33.581Z |
| A | 402 | 813 | GET | clean | api.hyperextend.xyz/v1/candles/BTC/1m/latest | 2000 -> 0x548fC289... | 2000 -> 0x548fC289... (eip155:8453) | 2026-12-30T23:32:34.341Z |
| A | 402 | 351 | GET | clean | api.printmoneylab.com/api/v1/kr-prices | 2000 -> 0xcF9223eC... | 2000 -> 0xcF9223eC... (eip155:8453) | 2026-12-30T23:32:35.355Z |
| A | 402 | 801 | GET | clean | x402.asterpay.io/v2/x402/crypto/prices | 7500 -> 0xd5f8481D... | 7500 -> 0xd5f8481D... (eip155:8453) | 2026-12-30T23:32:35.909Z |
| A | 402 | 218 | GET | clean | coil.trade/api/crypto/gate | 1000 -> 0x7B53524d... | 1000 -> 0x7B53524d... (eip155:8453) | 2026-12-30T23:32:36.911Z |
| A | 402 | 545 | POST | clean | stableupload.dev/api/upload | 5000 -> 0x06dFF3c8... | 5000 -> 0x06dFF3c8... (eip155:8453) | 2026-12-30T23:32:37.331Z |
| A | 402 | 443 | GET | clean | api.402rates.com/v1/ping | 1000 -> 0xf567Cfe0... | 1000 -> 0xf567Cfe0... (eip155:8453) | 2026-12-30T23:32:38.077Z |
| A | 402 | 196 | GET | clean | vibesprings.net/api/price/btc-usd | 2000 -> 0x38C06331... | 2000 -> 0x38C06331... (eip155:8453) | 2026-12-30T23:32:38.721Z |
| A | 402 | 520 | GET | clean | edgar.apitoll.cloud/v1/edgar/filings | 3000 -> 0x58BdAD5e... | 3000 -> 0x58BdAD5e... (eip155:8453) | 2026-12-30T23:32:39.119Z |
| A | 402 | 254 | GET | clean | websearch.use.x402atlas.com/search | 10000 -> 0xF752eEB7... | 10000 -> 0xF752eEB7... (eip155:8453) | 2026-12-30T23:32:39.840Z |
| A | 402 | 495 | GET | clean | x402.twit.sh/tweets/search | 6000 -> 0x9dBA4146... | 6000 -> 0x9dBA4146... (eip155:8453) | 2026-12-30T23:32:40.295Z |
| A | 402 | 212 | GET | clean | minifetch.com/api/v1/x402/preflight/url-check | 1000 -> 0xffA9155A... | 1000 -> 0xffA9155A... (eip155:8453) | 2026-12-30T23:32:40.991Z |
| A | 402 | 311 | GET | clean | theartillerist.com/api/v1/x402-trial | 1000 -> 0xf69586f5... | 1000 -> 0xf69586f5... (eip155:8453) | 2026-12-30T23:32:41.405Z |
| A | 402 | 119 | GET | clean | rubric-protocol.com/v1/x402/hedera-facts/exchange-rate | 1000 -> 0xaB6731A0... | 1000 -> 0xaB6731A0... (eip155:8453) | 2026-12-30T23:32:41.918Z |
| A | 402 | 257 | GET | clean | x402engine.app/api/crypto/price | 1000 -> 0x7dd5Be06... | 1000 -> 0x7dd5Be06... (eip155:8453) | 2026-12-30T23:32:42.237Z |
| A | 402 | 206 | GET | clean | wiki.use.x402atlas.com/summary | 5000 -> 0x6A706D6F... | 5000 -> 0x6A706D6F... (eip155:8453) | 2026-12-30T23:32:42.694Z |
| A | 402 | 601 | POST | clean | api.vapinetwork.ai/shim/o1/tokens | 2000 -> 0x1cAa1962... | 2000 -> 0x1cAa1962... (eip155:8453) | 2026-12-30T23:32:43.101Z |
| A | 402 | 881 | POST | clean | api.clawfetch.ai/fetch | 1000 -> 0xc2afB918... | 1000 -> 0xc2afB918... (eip155:8453) | 2026-12-30T23:32:43.904Z |
| A | 402 | 269 | GET | clean | twitter.use.x402atlas.com/search | 5000 -> 0x51D577C8... | 5000 -> 0x51D577C8... (eip155:8453) | 2026-12-30T23:32:44.986Z |
| C | 402 | 2494 | POST | PRICE_DRIFT | api.gondola-ai.com/v1/images/generations | 16531 -> 0x8180A3CB... | 10000 -> 0x8180A3CB... (eip155:8453) | 2026-12-30T23:32:45.456Z |
| A | 402 | 218 | GET | clean | scvd.store/api/buy/spot_check | 1000 -> 0xDD350976... | 1000 -> 0xDD350976... (eip155:8453) | 2026-12-30T23:32:48.152Z |
| A | 402 | 528 | GET | clean | search.cyberwarex.com/search | 4350 -> 0x058D0Cc5... | 4350 -> 0x058D0Cc5... (eip155:8453) | 2026-12-30T23:32:48.572Z |
| A | 402 | 221 | GET | clean | intel.degenscan.io/v1/pulse | 1000 -> 0x21f4A2DA... | 1000 -> 0x21f4A2DA... (eip155:8453) | 2026-12-30T23:32:49.305Z |
| A | 402 | 1483 | GET | clean | energy.halowerk.com/demo/paid-sample | 1000 -> 0x2880EdfF... | 1000 -> 0x2880EdfF... (eip155:8453) | 2026-12-30T23:32:49.726Z |
| F | 404 | 380 | GET | DEAD | base-gas-x402-production.up.railway.app/gas | 2000 -> 0x0D083590... | http 404 | 2026-12-30T23:32:51.411Z |
| A | 402 | 647 | GET | clean | agent402.tools/api/demand-radar | 50000 -> 0xaBF4FAbd... | 50000 -> 0xaBF4FAbd... (eip155:8453) | 2026-12-30T23:32:51.992Z |
| A | 402 | 148 | GET | clean | api.x402node.dev/forex/convert/cny/usd/cny-usd | 4000 -> 0x4466d4A8... | 4000 -> 0x4466d4A8... (eip155:8453) | 2026-12-30T23:32:52.843Z |
| A | 402 | 170 | GET | clean | www.x402scan.com/api/x402/merchants | 10000 -> 0x2EC4545f... | 10000 -> 0x2EC4545f... (eip155:8453) | 2026-12-30T23:32:53.192Z |
| A | 402 | 219 | GET | clean | hyperliquid-predict.use.x402atlas.com/outcomes | 5000 -> 0xA55B0646... | 5000 -> 0xA55B0646... (eip155:8453) | 2026-12-30T23:32:53.563Z |
| A | 402 | 236 | GET | clean | api.orcatrace.dev/v1/latest | 10000 -> 0xf444abc5... | 10000 -> 0xf444abc5... (eip155:8453) | 2026-12-30T23:32:53.983Z |
| A | 402 | 304 | POST | clean | api.run402.com/tiers/v1/prototype | 100000 -> 0x059D091D... | 100000 -> 0x059D091D... (eip155:8453) | 2026-12-30T23:32:54.420Z |
| A | 402 | 572 | GET | clean | proxy.suverse.io/v1/proxy/reskey_1166628d/bazaar-test | 1000 -> 0x260fbe1e... | 1000 -> 0x260fbe1e... (eip155:8453) | 2026-12-30T23:32:54.925Z |
| A | 402 | 386 | GET | clean | hypernatt.com/api/m2m/liq-radar | 1000 -> 0x5a78ace5... | 1000 -> 0x5a78ace5... (eip155:8453) | 2026-12-30T23:32:55.698Z |
| A | 402 | 402 | GET | clean | quartermaster.surewhynot.app/v1/gas | 1000 -> 0x5253666c... | 1000 -> 0x5253666c... (eip155:8453) | 2026-12-30T23:32:56.285Z |
| A | 402 | 1543 | POST | clean | api.surplusintelligence.ai/v1/chat/completions | 3302 -> 0x0F99fc0C... | 3302 -> 0x0F99fc0C... (eip155:8453) | 2026-12-30T23:32:56.888Z |
| A | 402 | 303 | GET | clean | api.losbeto.xyz/chain-block | 1000 -> 0xd5Ba9711... | 1000 -> 0xd5Ba9711... (eip155:8453) | 2026-12-30T23:32:58.632Z |
| A | 402 | 197 | GET | clean | x402-boj-macro-snapshot.vercel.app/api/boj/macro-snapshot | 1000 -> 0x4F0A5820... | 1000 -> 0x4F0A5820... (eip155:8453) | 2026-12-30T23:32:59.139Z |
| A | 402 | 114 | GET | clean | scraplingdata.xyz/v1/lookup/coin | 1000 -> 0x72C80C01... | 1000 -> 0x72C80C01... (eip155:8453) | 2026-12-30T23:32:59.536Z |
| A | 402 | 177 | GET | clean | stabletravel.dev/api/google-flights/search | 20000 -> 0xDd257723... | 20000 -> 0xDd257723... (eip155:8453) | 2026-12-30T23:32:59.851Z |
| A | 402 | 476 | GET | clean | apexfaucet.xyz/api/x402/page-markdown | 2000 -> 0xd334ab51... | 2000 -> 0xd334ab51... (eip155:8453) | 2026-12-30T23:33:00.229Z |
| A | 402 | 169 | GET | clean | headers.use.x402atlas.com/ | 10000 -> 0x7f8043c4... | 10000 -> 0x7f8043c4... (eip155:8453) | 2026-12-30T23:33:00.913Z |
| A | 402 | 301 | POST | clean | tolca.tonbot.ca/v1/web-search | 8000 -> 0x35F0B86a... | 8000 -> 0x35F0B86a... (eip155:8453) | 2026-12-30T23:33:01.283Z |
| A | 402 | 230 | GET | clean | api.kadec0.xyz/v1/weather | 10000 -> 0x4df66B6c... | 10000 -> 0x4df66B6c... (eip155:8453) | 2026-12-30T23:33:01.785Z |
| A | 402 | 354 | GET | clean | lionx402.com/api/x402/wallet-screen-json | 1000 -> 0x68e3E782... | 1000 -> 0x68e3E782... (eip155:8453) | 2026-12-30T23:33:02.216Z |
| A | 402 | 93 | GET | clean | nbu.navistri.com/v1/rates | 1000 -> 0x44e5eBeB... | 1000 -> 0x44e5eBeB... (eip155:8453) | 2026-12-30T23:33:02.771Z |
| A | 402 | 416 | GET | clean | sift.srv1996466.hstgr.cloud/v1/crypto/gas | 1000 -> 0x33d25C0A... | 1000 -> 0x33d25C0A... (eip155:8453) | 2026-12-30T23:33:03.065Z |
| A | 402 | 203 | GET | clean | netintel.dev/weather/current | 2000 -> 0xdaDc3354... | 2000 -> 0xdaDc3354... (eip155:8453) | 2026-12-30T23:33:03.681Z |
| A | 402 | 180 | GET | clean | api.you.com/v1/search | 5000 -> 0xc327D0aE... | 5000 -> 0xc327D0aE... (eip155:8453) | 2026-12-30T23:33:04.087Z |
| A | 402 | 177 | GET | clean | polymarket-signal-api.pwnker-polymarket-signals.workers.dev/v1/performance | 1000 -> 0x338d8649... | 1000 -> 0x338d8649... (eip155:8453) | 2026-12-30T23:33:04.469Z |
| A | 402 | 151 | POST | clean | x240.jvnclk88.workers.dev/url/check | 2000 -> 0x1ad4667e... | 2000 -> 0x1ad4667e... (eip155:8453) | 2026-12-30T23:33:04.847Z |
| A | 402 | 207 | GET | clean | pro-api.coinmarketcap.com/x402/v1/dex/search | 10000 -> 0x3C5f3a6c... | 10000 -> 0x3C5f3a6c... (eip155:8453) | 2026-12-30T23:33:05.199Z |
| A | 402 | 167 | GET | clean | api.myceliasignal.com/oracle/price/btc/usd | 10000 -> 0xD593832C... | 10000 -> 0xD593832C... (eip155:8453) | 2026-12-30T23:33:05.607Z |
| A | 402 | 410 | POST | clean | api.flashpoint.ai/mcp | 50000 -> 0xbaf52b0f... | 50000 -> 0xbaf52b0f... (eip155:8453) | 2026-12-30T23:33:05.976Z |
| A | 402 | 254 | GET | clean | 7mavs5vu7ggbhtxvbavdgs26qa0cbawg.lambda-url.us-east-1.on.aws/paid/interest-rates | 1000 -> 0xB684898D... | 1000 -> 0xB684898D... (eip155:8453) | 2026-12-30T23:33:06.587Z |
| A | 402 | 145 | GET | clean | agent.massive.com/v2/reference/news | 10000 -> 0x525f6dDc... | 10000 -> 0x525f6dDc... (eip155:8453) | 2026-12-30T23:33:07.043Z |
| A | 402 | 1283 | POST | clean | api.chit402.com/v1/chat/completions | 2000 -> 0x23f71341... | 2000 -> 0x23f71341... (eip155:8453) | 2026-12-30T23:33:07.389Z |
| F | 410 | 87 | GET | DEAD | apix402data.com/api/crypto/news | 2000 -> 0x17ea1c2a... | http 410 | 2026-12-30T23:33:08.873Z |
| F | 200 | 203 | GET | DEAD | enrichmatch.dev/api/v1/enrich/person | 30000 -> 0x7C380960... | http 200 | 2026-12-30T23:33:09.161Z |
| A | 402 | 226 | GET | clean | fundamental-scores-x402.onrender.com/v1/sample | 1000 -> 0x4efa4776... | 1000 -> 0x4efa4776... (eip155:8453) | 2026-12-30T23:33:09.565Z |
| A | 402 | 215 | GET | clean | workspace-x402-paywall.onrender.com/utils/uuid | 1000 -> 0xD7CDd563... | 1000 -> 0xD7CDd563... (eip155:8453) | 2026-12-30T23:33:09.994Z |
| C | 402 | 410 | GET | PRICE_DRIFT | x402-seller-pmlm.onrender.com/price | 1000 -> 0x079471E6... | 5000 -> 0x079471E6... (eip155:8453) | 2026-12-30T23:33:10.410Z |
| A | 402 | 506 | GET | clean | gas.apitoll.cloud/v1/base/gas | 1000 -> 0xcc69d619... | 1000 -> 0xcc69d619... (eip155:8453) | 2026-12-30T23:33:11.021Z |
| A | 402 | 170 | GET | clean | fomo.x4o2.com/v1/leaderboard | 1000 -> 0x46E18AA6... | 1000 -> 0x46E18AA6... (eip155:8453) | 2026-12-30T23:33:11.728Z |
| A | 402 | 298 | GET | clean | br-intelligence.brverify-api.workers.dev/v1/ptax | 2000 -> 0xe0c665a4... | 2000 -> 0xe0c665a4... (eip155:8453) | 2026-12-30T23:33:12.099Z |
| A | 402 | 1311 | POST | clean | ask.singitai.app/v1/chat/completions | 1500 -> 0xC23d1Dc0... | 1500 -> 0xC23d1Dc0... (eip155:8453) | 2026-12-30T23:33:12.598Z |
| A | 402 | 159 | GET | clean | horizonpulse.dev/api/pulse | 2000 -> 0x5b32c973... | 2000 -> 0x5b32c973... (eip155:8453) | 2026-12-30T23:33:14.115Z |
| A | 402 | 188 | GET | clean | agent-tools-production-e6aa.up.railway.app/v1/site-check | 2000 -> 0x1254f70c... | 2000 -> 0x1254f70c... (eip155:8453) | 2026-12-30T23:33:14.475Z |
| A | 402 | 611 | GET | clean | api.sitecheck-api.workers.dev/api/fx | 2000 -> 0xb8491F95... | 2000 -> 0xb8491F95... (eip155:8453) | 2026-12-30T23:33:14.866Z |
| A | 402 | 289 | GET | clean | polynews.news/api/v1/feed | 1000 -> 0x6ee49a78... | 1000 -> 0x6ee49a78... (eip155:8453) | 2026-12-30T23:33:15.678Z |
| F | 502 | 513 | GET | DEAD | weather.agentic-jp.com/areas | 1000 -> 0x38c9F689... | http 502 | 2026-12-30T23:33:16.168Z |
| C | 402 | 511 | GET | PAYEE_MISMATCH | api.aurenic.org/treasury/debt | 1000 -> 0x594BB80b... | 1000 -> 0x7C3D8F65... (eip155:8453) | 2026-12-30T23:33:16.882Z |
| A | 402 | 992 | POST | clean | agentbit.app/v1/web/search | 15000 -> 0x4395C7e3... | 15000 -> 0x4395C7e3... (eip155:8453) | 2026-12-30T23:33:17.594Z |
| C | 402 | 242 | POST | PRICE_DRIFT | api.koinelix.com/v1/images/generations | 6000 -> 0x8883a495... | 10000 -> 0x8883a495... (eip155:8453) | 2026-12-30T23:33:18.788Z |
| A | 402 | 561 | GET | clean | api.crawlwitness.com/v1/can-use | 1000 -> 0xa20F0b8A... | 1000 -> 0xa20F0b8A... (eip155:8453) | 2026-12-30T23:33:19.232Z |
| A | 402 | 320 | POST | clean | x402.gennius.one/rewards/purchase | 6750 -> 0xccc08D57... | 6750 -> 0xccc08D57... (eip155:8453) | 2026-12-30T23:33:19.996Z |
| A | 402 | 491 | POST | clean | auditor-x402.onrender.com/api/base-gas-optimizer | 2000 -> 0xbC94aCb9... | 2000 -> 0xbC94aCb9... (eip155:8453) | 2026-12-30T23:33:20.517Z |
| A | 402 | 231 | POST | clean | api.arkm.com/x402/intelligence/address | 200000 -> 0x942bD3E3... | 200000 -> 0x942bD3E3... (eip155:8453) | 2026-12-30T23:33:21.209Z |
| A | 402 | 790 | POST | clean | pool.linkrra.com/api/billing/x402/chat/completions | 1000 -> 0x1f291B5B... | 1000 -> 0x1f291B5B... (eip155:8453) | 2026-12-30T23:33:21.641Z |
| A | 402 | 224 | GET | clean | coingecko.use.x402atlas.com/price | 5000 -> 0x32793F68... | 5000 -> 0x32793F68... (eip155:8453) | 2026-12-30T23:33:22.632Z |
| A | 402 | 249 | GET | clean | brasil-dados-api.onrender.com/cambio | 2000 -> 0x649006bC... | 2000 -> 0x649006bC... (eip155:8453) | 2026-12-30T23:33:23.057Z |
| A | 402 | 414 | GET | clean | api.anchor-x402.com/v1/price/token | 1000 -> 0x127462e2... | 1000 -> 0x127462e2... (eip155:8453) | 2026-12-30T23:33:23.508Z |
| A | 402 | 574 | GET | clean | api.aestheticdata.io/x402/brands | 1000 -> 0x407ebFbE... | 1000 -> 0x407ebFbE... (eip155:8453) | 2026-12-30T23:33:24.123Z |
| A | 402 | 915 | GET | clean | api.justaname.id/ens/v2/resolve | 5000 -> 0xc529edd6... | 5000 -> 0xc529edd6... (eip155:8453) | 2026-12-30T23:33:24.899Z |
| A | 402 | 93 | GET | clean | bob.assimilatethis.com/search | 5000 -> 0x87D2c780... | 5000 -> 0x87D2c780... (eip155:8453) | 2026-12-30T23:33:26.014Z |
| A | 402 | 217 | POST | clean | data.tollkit.dev/sec/company | 2000 -> 0x6b11C413... | 2000 -> 0x6b11C413... (eip155:8453) | 2026-12-30T23:33:26.308Z |
| C | 402 | 7948 | GET | PRICE_DRIFT, SLOW | api.agentweather.io/v1/pulse/storm | 3000 -> 0xA15c55f3... | 1000 -> 0xA15c55f3... (eip155:8453) | 2026-12-30T23:33:26.727Z |
| A | 402 | 684 | POST | clean | api.macaroonnetwork.com/execute/domain-ssl-check-v1 | 1000 -> 0x283fd6e5... | 1000 -> 0x283fd6e5... (eip155:8453) | 2026-12-30T23:33:34.877Z |
| C | 402 | 228 | GET | PRICE_DRIFT | www.x402financialdata.com/crypto-prices | 5000 -> 0xe4181c7d... | 10000 -> 0xe4181c7d... (eip155:8453) | 2026-12-30T23:33:35.833Z |
| F | 400 | 897 | GET | DEAD | api.x402passport.xyz/v1/x402/passport/:wallet | 50000 -> 0x283D48a1... | http 400 | 2026-12-30T23:33:36.262Z |
| A | 402 | 231 | GET | clean | agentforge-taupe.vercel.app/v1/ping | 1000 -> 0xFA6F352E... | 1000 -> 0xFA6F352E... (eip155:8453) | 2026-12-30T23:33:37.360Z |
| A | 402 | 1064 | POST | clean | gamemaxxing.baes.so/api/agent/v1/search | 1000 -> 0x702ba464... | 1000 -> 0x702ba464... (eip155:8453) | 2026-12-30T23:33:37.792Z |
| A | 402 | 303 | POST | clean | notary.forgemesh.io/api/notarize | 5000 -> 0x814EfE78... | 5000 -> 0x814EfE78... (eip155:8453) | 2026-12-30T23:33:39.057Z |
| A | 402 | 1211 | POST | clean | api.specstream.ai/v1/extract | 2000 -> 0x3BaE2D47... | 2000 -> 0x3BaE2D47... (eip155:8453) | 2026-12-30T23:33:39.562Z |
| A | 402 | 242 | GET | clean | certbeforepay.com/v1/feed | 20000 -> 0xfcae7e83... | 20000 -> 0xfcae7e83... (eip155:8453) | 2026-12-30T23:33:40.974Z |
| A | 402 | 213 | GET | clean | relay.imagiolabs.com/health | 2000 -> 0xcdd03e4d... | 2000 -> 0xcdd03e4d... (eip155:8453) | 2026-12-30T23:33:41.418Z |
| A | 402 | 4220 | POST | clean | wafermap.xyz/v1/gas-now | 1000 -> 0xefa0FDf4... | 1000 -> 0xefa0FDf4... (eip155:8453) | 2026-12-30T23:33:41.832Z |
| F | ERR | 109 | - | DEAD | api.metalend.tech/v1/services | 1000 -> 0x7d6E22db... | fetch failed | 2026-12-30T23:33:46.253Z |
| A | 402 | 252 | GET | clean | api.signalfuse.co/v1/regime | 1000 -> 0xf080a1Aa... | 1000 -> 0xf080a1Aa... (eip155:8453) | 2026-12-30T23:33:46.563Z |
| A | 402 | 264 | GET | clean | agentkit-x402-buy.netlify.app/api/eth-price | 1000 -> 0xEb76f344... | 1000 -> 0xEb76f344... (eip155:8453) | 2026-12-30T23:33:47.016Z |
| A | 402 | 282 | GET | clean | api.govparse.io/v1/stats/sponsors | 1000 -> 0x3873d15C... | 1000 -> 0x3873d15C... (eip155:8453) | 2026-12-30T23:33:47.481Z |
| A | 402 | 511 | POST | clean | stablestudio.dev/api/upload | 10000 -> 0x07F06795... | 10000 -> 0x07F06795... (eip155:8453) | 2026-12-30T23:33:47.964Z |
| A | 402 | 351 | GET | clean | agent-web-tools.agent-web-tools.workers.dev/v1/check | 1000 -> 0xF22b154E... | 1000 -> 0xF22b154E... (eip155:8453) | 2026-12-30T23:33:48.676Z |
| C | 402 | 445 | GET | PRICE_DRIFT | api.zkrobotics.fr/x402/weather/forecast | 2000 -> 0x60fd9785... | 4000 -> 0x60fd9785... (eip155:8453) | 2026-12-30T23:33:49.227Z |
| A | 402 | 1278 | GET | clean | api.aidress.ai/pay/agent_ottoai_crypto_news | 1000 -> 0x0E84dDEd... | 1000 -> 0x0E84dDEd... (eip155:8453) | 2026-12-30T23:33:49.873Z |
| A | 402 | 368 | GET | clean | agent-reader.agent-reader.workers.dev/dns | 3000 -> 0x88096B3d... | 3000 -> 0x88096B3d... (eip155:8453) | 2026-12-30T23:33:51.352Z |
| A | 402 | 287 | GET | clean | api.stablecoingateways.com/v1/sanctions/address | 2000 -> 0x39BF4378... | 2000 -> 0x39BF4378... (eip155:8453) | 2026-12-30T23:33:51.921Z |
| A | 402 | 479 | GET | clean | toolsmith-api.dassad10.workers.dev/t/crypto/gas | 2000 -> 0x84FA7Ea8... | 2000 -> 0x84FA7Ea8... (eip155:8453) | 2026-12-30T23:33:52.410Z |
| A | 402 | 715 | POST | clean | www.u2a.com.au/api/mcp/recommend-depin | 1000 -> 0x886e7a8d... | 1000 -> 0x886e7a8d... (eip155:8453) | 2026-12-30T23:33:53.090Z |
| A | 402 | 186 | GET | clean | offercheck.offercheck.workers.dev/v1/read | 1000 -> 0xB9721FDD... | 1000 -> 0xB9721FDD... (eip155:8453) | 2026-12-30T23:33:54.006Z |
| F | 503 | 282 | GET | DEAD | agent-toolbox.zafermemon87.workers.dev/v1/fx | 1000 -> 0xa4101502... | http 503 | 2026-12-30T23:33:54.393Z |
| A | 402 | 87 | GET | clean | nordata.hihat.workers.dev/helligdager | 1000 -> 0xF00679CD... | 1000 -> 0xF00679CD... (eip155:8453) | 2026-12-30T23:33:54.875Z |
| A | 402 | 3543 | GET | clean | api.fetchx402.com/v1/tools/dns | 5000 -> 0x33236133... | 5000 -> 0x33236133... (eip155:8453) | 2026-12-30T23:33:55.163Z |
| A | 402 | 376 | GET | clean | agent-tools.jbarkules.workers.dev/v1/fx/rates | 1000 -> 0x0dEA0030... | 1000 -> 0x0dEA0030... (eip155:8453) | 2026-12-30T23:33:58.907Z |
| A | 402 | 315 | GET | clean | api.fadeandco.workers.dev/api/agent-intel/crosschain-gas-priority-fee | 2000 -> 0xb8491F95... | 2000 -> 0xb8491F95... (eip155:8453) | 2026-12-30T23:33:59.484Z |
| A | 402 | 425 | GET | clean | x402.glassnode.com/v1/metrics/market/mvrv | 50000 -> 0x1f81da45... | 50000 -> 0x1f81da45... (eip155:8453) | 2026-12-30T23:34:00.000Z |
| A | 402 | 227 | GET | clean | agent-tools-7936.onrender.com/preflight | 1000 -> 0xb3Ecf17D... | 1000 -> 0xb3Ecf17D... (eip155:8453) | 2026-12-30T23:34:00.627Z |
| A | 402 | 595 | POST | clean | verifier.quantumshieldlabs.dev/x402/preflight | 5000 -> 0x550205EC... | 5000 -> 0x550205EC... (eip155:8453) | 2026-12-30T23:34:01.055Z |
| A | 402 | 854 | POST | clean | softbot-reader-mainnet.softbot.workers.dev/v1/read | 3000 -> 0xC68F3cCa... | 3000 -> 0xC68F3cCa... (eip155:8453) | 2026-12-30T23:34:01.851Z |
| A | 402 | 574 | GET | clean | api.api-agent-ia.ch/gaz | 1000 -> 0xA1decC44... | 1000 -> 0xA1decC44... (eip155:8453) | 2026-12-30T23:34:02.906Z |
| A | 402 | 237 | GET | clean | gateway.spraay.app/bittensor/v1/models | 1000 -> 0x86e43BD1... | 1000 -> 0x86e43BD1... (eip155:8453) | 2026-12-30T23:34:03.681Z |
| A | 402 | 152 | GET | clean | www.robbiegeorgephotography.com/v1/query/atomic/robbie-george-biography-plate | 5000 -> 0xb0d0207b... | 5000 -> 0xb0d0207b... (eip155:8453) | 2026-12-30T23:34:04.120Z |
| A | 402 | 294 | GET | clean | commandguard.grindfree.net/v1/sql | 1000 -> 0xe4b58279... | 1000 -> 0xe4b58279... (eip155:8453) | 2026-12-30T23:34:04.474Z |
| A | 402 | 839 | POST | clean | api.fresh402.com/v1/check | 5000 -> 0xFAC492A8... | 5000 -> 0xFAC492A8... (eip155:8453) | 2026-12-30T23:34:04.969Z |
| A | 402 | 142 | GET | clean | bursar-provider.bursar.workers.dev/quote | 1000 -> 0x5210D8df... | 1000 -> 0x5210D8df... (eip155:8453) | 2026-12-30T23:34:06.009Z |
| F | 530 | 96 | GET | DEAD | tienda.textokit.store/api/crypto-prices | 1000 -> 0x6b5aF992... | http 530 | 2026-12-30T23:34:06.352Z |
| A | 402 | 281 | POST | clean | api.agentsearchhq.com/x402/v1/extract | 2000 -> 0xC49B1578... | 2000 -> 0xC49B1578... (eip155:8453) | 2026-12-30T23:34:06.648Z |
| C | 402 | 2898 | POST | PRICE_DRIFT | coord.taifoon.dev/v1/x402/class/inference.metered | 1512 -> 0x3574999d... | 1000 -> 0x3574999d... (eip155:8453) | 2026-12-30T23:34:07.130Z |
| A | 402 | 886 | GET | clean | api.eucompliance.tools/x402/price | 100000 -> 0x478bCdeA... | 100000 -> 0x478bCdeA... (eip155:8453) | 2026-12-30T23:34:10.231Z |
| A | 402 | 419 | POST | clean | chess402.vercel.app/api/puzzle/daily | 1000 -> 0xfbd46201... | 1000 -> 0xfbd46201... (eip155:8453) | 2026-12-30T23:34:11.317Z |
| A | 402 | 453 | POST | clean | x402.forgemesh.io/daily | 5000 -> 0x84A1827F... | 5000 -> 0x84A1827F... (eip155:8453) | 2026-12-30T23:34:11.937Z |
| A | 402 | 640 | POST | clean | billboard.x402.paywithlocus.com/billboard/get-price | 1000 -> 0x3C5CBe28... | 1000 -> 0x3C5CBe28... (eip155:8453) | 2026-12-30T23:34:12.590Z |
| A | 402 | 178 | GET | clean | x402.klimalabs.com/api/catalog | 1000 -> 0xf624f9Fe... | 1000 -> 0xf624f9Fe... (eip155:8453) | 2026-12-30T23:34:13.431Z |
| A | 402 | 516 | GET | clean | news.apitoll.cloud/v1/cointelegraph/news | 1000 -> 0xcc69d619... | 1000 -> 0xcc69d619... (eip155:8453) | 2026-12-30T23:34:13.810Z |
| C | 402 | 188 | GET | PRICE_DRIFT | kronossignals.com/api/v1/funding-extremes | 20000 -> 0x36038e1d... | 50000 -> 0x36038e1d... (eip155:8453) | 2026-12-30T23:34:14.526Z |
| A | 402 | 284 | POST | clean | crypto.openverbs.com/v1/price | 1000 -> 0xb3f4de10... | 1000 -> 0xb3f4de10... (eip155:8453) | 2026-12-30T23:34:14.915Z |
| A | 402 | 810 | POST | clean | rpc.nodeflare.app/base/x402 | 1000 -> 0x9d86e0e7... | 1000 -> 0x9d86e0e7... (eip155:8453) | 2026-12-30T23:34:15.401Z |
| A | 402 | 202 | GET | clean | quantagentshop.com/v1/ip-geo | 9900 -> 0x4d8d8D4f... | 9900 -> 0x4d8d8D4f... (eip155:8453) | 2026-12-30T23:34:16.412Z |
| A | 402 | 190 | GET | clean | deskfeed.dev/v1/events | 5000 -> 0xff0e58F2... | 5000 -> 0xff0e58F2... (eip155:8453) | 2026-12-30T23:34:16.814Z |
| A | 402 | 117 | GET | clean | kushbitx.com/api/agentproof-quick-check | 1000 -> 0x0d68028d... | 1000 -> 0x0d68028d... (eip155:8453) | 2026-12-30T23:34:17.205Z |
| A | 402 | 563 | POST | clean | convert.guru/api/x402/v1/detect-file-type | 2000 -> 0x222c4F00... | 2000 -> 0x222c4F00... (eip155:8453) | 2026-12-30T23:34:17.523Z |
| A | 402 | 153 | GET | clean | appstore.use.x402atlas.com/search | 20000 -> 0x59ea036C... | 20000 -> 0x59ea036C... (eip155:8453) | 2026-12-30T23:34:18.287Z |
| A | 402 | 197 | GET | clean | x402-data-api.sigrunner.workers.dev/defi/yields | 1000 -> 0x5765ae06... | 1000 -> 0x5765ae06... (eip155:8453) | 2026-12-30T23:34:18.641Z |
| A | 402 | 509 | POST | clean | material.halowerk.com/awg-metric | 1000 -> 0x2880EdfF... | 1000 -> 0x2880EdfF... (eip155:8453) | 2026-12-30T23:34:19.040Z |
| A | 402 | 86 | GET | clean | tariffmonkee.com/paid/ping | 1000 -> 0x0FAD15c9... | 1000 -> 0x0FAD15c9... (eip155:8453) | 2026-12-30T23:34:19.750Z |
| A | 402 | 448 | POST | clean | api.blockchain.info/explorer-gateway-kt/x402/btc/transaction | 5000 -> 0x995ffeF6... | 5000 -> 0x995ffeF6... (eip155:8453) | 2026-12-30T23:34:20.038Z |
| F | 404 | 769 | GET | DEAD | www.cultos.dev/services/hash-integrity | 1000 -> 0xD494A454... | http 404 | 2026-12-30T23:34:20.686Z |
| A | 402 | 426 | POST | clean | jev-x402.vercel.app/jev | 1000 -> 0xE813d34C... | 1000 -> 0xE813d34C... (eip155:8453) | 2026-12-30T23:34:21.656Z |
| A | 402 | 309 | GET | clean | api.youraitools.co/pkgguard/v1/package | 1000 -> 0x3c1A1E01... | 1000 -> 0x3c1A1E01... (eip155:8453) | 2026-12-30T23:34:22.283Z |
| A | 402 | 337 | GET | clean | api.webbersites.com/api/geo | 1000 -> 0xdd5fcEa8... | 1000 -> 0xdd5fcEa8... (eip155:8453) | 2026-12-30T23:34:22.793Z |
| A | 402 | 232 | GET | clean | x402-crypto-data.vercel.app/api/yields | 2000 -> 0x23c92064... | 2000 -> 0x23c92064... (eip155:8453) | 2026-12-30T23:34:23.331Z |
| A | 402 | 308 | GET | clean | api.healthtravel-api.workers.dev/api/travel/bringatrailer-auctions | 2000 -> 0xb8491F95... | 2000 -> 0xb8491F95... (eip155:8453) | 2026-12-30T23:34:23.764Z |
| F | 200 | 775 | GET | DEAD | x402.agentutility.ai/ip-asn | 1000 -> 0x6c0752c0... | http 200 | 2026-12-30T23:34:24.274Z |
| A | 402 | 515 | GET | clean | api.biotechcatalystsentinel.com/v1/catalysts/upcoming | 20000 -> 0xcD897513... | 20000 -> 0xcD897513... (eip155:8453) | 2026-12-30T23:34:25.250Z |
| A | 402 | 1002 | POST | clean | x402.onhub.ai/v1/chat/completions | 2000 -> 0x53884EF9... | 2000 -> 0x53884EF9... (eip155:8453) | 2026-12-30T23:34:25.966Z |
| A | 402 | 181 | GET | clean | imagegen.coinopai.com/prompt-styles | 5000 -> 0x4C1a4FcE... | 5000 -> 0x4C1a4FcE... (eip155:8453) | 2026-12-30T23:34:27.168Z |
| F | 200 | 439 | GET | DEAD | md.fastdb.in/pulse/odds | 1000 -> 0x072F3a2b... | http 200 | 2026-12-30T23:34:27.550Z |
| A | 402 | 585 | GET | clean | agentx.sale/x402/protocol-lint | 10000 -> 0x9702dDF8... | 10000 -> 0x9702dDF8... (eip155:8453) | 2026-12-30T23:34:28.190Z |
| C | 402 | 90 | GET | PAYEE_MISMATCH | ai-data-marketplace-1042299154756.us-central1.run.app/api/v1/ens_resolve | 1000 -> 0x8647F7D7... | 1000 -> 0xf44e37d2... (eip155:8453) | 2026-12-30T23:34:28.976Z |
| A | 402 | 157 | GET | clean | fanfare.run/nba/teams | 1000 -> 0x41AdeE1e... | 1000 -> 0x41AdeE1e... (eip155:8453) | 2026-12-30T23:34:29.267Z |
| A | 402 | 909 | POST | clean | synap402.com/api/billing/x402/chat/completions | 1000 -> 0x1f291B5B... | 1000 -> 0x1f291B5B... (eip155:8453) | 2026-12-30T23:34:29.625Z |
| A | 402 | 194 | GET | clean | web.kagurazaka.dev/v1/qr | 1000 -> 0xF1643BD0... | 1000 -> 0xF1643BD0... (eip155:8453) | 2026-12-30T23:34:30.735Z |
| A | 402 | 404 | GET | clean | soroban.phoenixrefurbtools.workers.dev/v1/jp/is-business-day | 2000 -> 0xD53Bb51b... | 2000 -> 0xD53Bb51b... (eip155:8453) | 2026-12-30T23:34:31.130Z |
| A | 402 | 179 | GET | clean | geo402.com/api/fetch | 5000 -> 0x820bb893... | 5000 -> 0x820bb893... (eip155:8453) | 2026-12-30T23:34:31.735Z |
| A | 402 | 125 | GET | clean | ontarioprotocol.com/api/x402/base/gas | 1500 -> 0xa2d72aBF... | 1500 -> 0xa2d72aBF... (eip155:8453) | 2026-12-30T23:34:32.115Z |
| A | 402 | 216 | GET | clean | agent-read-proxy.agent-read-proxy.workers.dev/v1/read | 2000 -> 0xB11f24da... | 2000 -> 0xB11f24da... (eip155:8453) | 2026-12-30T23:34:32.441Z |
| A | 402 | 238 | GET | clean | finder.kagurazaka.dev/v1/find | 5000 -> 0xF1643BD0... | 5000 -> 0xF1643BD0... (eip155:8453) | 2026-12-30T23:34:32.858Z |
| A | 402 | 640 | POST | clean | api.opencheap.si/v1/chat/completions | 1000 -> 0xa123E634... | 1000 -> 0xa123E634... (eip155:8453) | 2026-12-30T23:34:33.297Z |
| A | 402 | 830 | GET | clean | chainhilt.ai/api/v1/bridge/status | 1000 -> 0xdECE8E83... | 1000 -> 0xdECE8E83... (eip155:8453) | 2026-12-30T23:34:34.139Z |
| C | 402 | 172 | GET | PRICE_DRIFT | api.videodataapi.com/v1/youtube/video | 1000 -> 0xBaCD578c... | 2000 -> 0xBaCD578c... (eip155:8453) | 2026-12-30T23:34:35.170Z |
| A | 402 | 1174 | GET | clean | api.locus.report/api/locus-nfip-claims | 10000 -> 0xF121fbec... | 10000 -> 0xF121fbec... (eip155:8453) | 2026-12-30T23:34:35.542Z |
| C | 402 | 337 | POST | PRICE_DRIFT | currency-api-production-4a8d.up.railway.app/crypto/price | 1000 -> 0xFFc458dB... | 2000 -> 0xFFc458dB... (eip155:8453) | 2026-12-30T23:34:44.919Z |
| C | 402 | 198 | GET | PRICE_DRIFT | api.shortvidapi.com/v1/users/profile | 1000 -> 0xB67d92E7... | 2000 -> 0xB67d92E7... (eip155:8453) | 2026-12-30T23:34:45.456Z |
| F | 410 | 192 | GET | DEAD | api.cheapxapi.com/twitter/user/info | 1000 -> 0xc5cdb399... | http 410 | 2026-12-30T23:34:45.855Z |
| A | 402 | 207 | GET | clean | api.forumdataapi.com/v1/subreddit/info | 2000 -> 0x2ECF56Cc... | 2000 -> 0x2ECF56Cc... (eip155:8453) | 2026-12-30T23:34:46.248Z |
| A | 402 | 229 | GET | clean | joyful-charm-production-bf6d.up.railway.app/stats | 1000 -> 0x1394A802... | 1000 -> 0x1394A802... (eip155:8453) | 2026-12-30T23:34:46.657Z |
| A | 402 | 816 | GET | clean | store.cryptotradecalc.com/api/timestamp | 1000 -> 0x7849Ed8A... | 1000 -> 0x7849Ed8A... (eip155:8453) | 2026-12-30T23:34:47.089Z |
| A | 402 | 326 | POST | clean | twin.unykorn.org/chain/gas-price | 1000 -> 0x7d9a65d0... | 1000 -> 0x7d9a65d0... (eip155:8453) | 2026-12-30T23:34:48.106Z |
| A | 402 | 292 | GET | clean | api.avedaris.com/v1/paid/delivery-proof | 1000 -> 0x6c10344d... | 1000 -> 0x6c10344d... (eip155:8453) | 2026-12-30T23:34:48.633Z |
| F | 404 | 385 | GET | DEAD | api.botx402.io/base-address-balance | 10000 -> 0x007bc398... | http 404 | 2026-12-30T23:34:49.126Z |
| A | 402 | 557 | POST | clean | api.aarn.space/v1/web/read | 2000 -> 0x5B34cAc2... | 2000 -> 0x5B34cAc2... (eip155:8453) | 2026-12-30T23:34:49.712Z |
| A | 402 | 327 | POST | clean | kino402.com/v1/audio/tts | 7000 -> 0x2A266c87... | 7000 -> 0x2A266c87... (eip155:8453) | 2026-12-30T23:34:50.470Z |
| A | 402 | 174 | GET | clean | www.x402pulse.dev/v1/wallstreet/yield-curve | 1400 -> 0x5e901f97... | 1400 -> 0x5e901f97... (eip155:8453) | 2026-12-30T23:34:50.997Z |
| C | 402 | 241 | GET | PRICE_DRIFT | opendata402.com/v1/inflation/eu | 1000 -> 0x295AA6c5... | 2000 -> 0x295AA6c5... (eip155:8453) | 2026-12-30T23:34:51.372Z |
| F | ERR | 46 | - | DEAD | yields.genexxis.com/rate | 5000 -> 0x9287e310... | fetch failed | 2026-12-30T23:34:51.814Z |
| A | 402 | 527 | GET | clean | weather.cyberwarex.com/forecast | 2000 -> 0x058D0Cc5... | 2000 -> 0x058D0Cc5... (eip155:8453) | 2026-12-30T23:34:52.060Z |
| A | 402 | 204 | GET | clean | agent-guild-5d5r.onrender.com/flags | 5000 -> 0xaa4E3ba0... | 5000 -> 0xaa4E3ba0... (eip155:8453) | 2026-12-30T23:34:52.792Z |
| A | 402 | 274 | GET | clean | cdp-agent-0-01.onrender.com/ | 1000 -> 0xed7d30e8... | 1000 -> 0xed7d30e8... (eip155:8453) | 2026-12-30T23:34:53.198Z |
| A | 402 | 229 | GET | clean | rooms.aurmada.com/x402/v1/rooms/search | 1000 -> 0xEf56E1Fa... | 1000 -> 0xEf56E1Fa... (eip155:8453) | 2026-12-30T23:34:53.673Z |
| A | 402 | 332 | GET | clean | api.jexxa.org/v1/query | 5000 -> 0x747F1b82... | 5000 -> 0x747F1b82... (eip155:8453) | 2026-12-30T23:34:54.103Z |
| A | 402 | 769 | POST | clean | modelmarket.dev/x402/histor-check | 1000 -> 0x1218ff36... | 1000 -> 0x1218ff36... (eip155:8453) | 2026-12-30T23:34:54.635Z |
| A | 402 | 525 | GET | clean | agentshield.live/fx | 5000 -> 0xC87e9a5F... | 5000 -> 0xC87e9a5F... (eip155:8453) | 2026-12-30T23:34:55.605Z |
| F | 530 | 92 | GET | DEAD | x402.deepsense.stream/api/v1/market/gas | 1000 -> 0xD1E706Df... | http 530 | 2026-12-30T23:34:56.331Z |
| A | 402 | 232 | GET | clean | tollbooth-hello.sjwilliams8.workers.dev/hello | 1000 -> 0xb3e7993E... | 1000 -> 0xb3e7993E... (eip155:8453) | 2026-12-30T23:34:56.624Z |
| A | 402 | 91 | GET | clean | nzdata.zakwins.workers.dev/nz/working-days | 2000 -> 0xD79E20b5... | 2000 -> 0xD79E20b5... (eip155:8453) | 2026-12-30T23:34:57.057Z |
| A | 402 | 320 | POST | clean | mart402.com/v1/pdf-info | 1000 -> 0xE3244a21... | 1000 -> 0xE3244a21... (eip155:8453) | 2026-12-30T23:34:57.348Z |
| A | 402 | 254 | GET | clean | kaisha-api.hp-vladic.workers.dev/calendar/holidays | 2000 -> 0xF2A6416E... | 2000 -> 0xF2A6416E... (eip155:8453) | 2026-12-30T23:34:57.869Z |
| A | 402 | 1050 | POST | clean | apiacre.com/v1/data/timezone-convert | 2000 -> 0xa0BFa4f0... | 2000 -> 0xa0BFa4f0... (eip155:8453) | 2026-12-30T23:34:58.324Z |
| A | 402 | 967 | POST | clean | http--forest-gas-station-mainnet--lcjl27p8lmjs.code.run/crypto/spot-price | 1000 -> 0xb48D9181... | 1000 -> 0xb48D9181... (eip155:8453) | 2026-12-30T23:34:59.576Z |
| A | 402 | 689 | POST | clean | tempo.halowerk.com/v1/pruef/tempo/anfragen/weiterleitung | 1000 -> 0x2880EdfF... | 1000 -> 0x2880EdfF... (eip155:8453) | 2026-12-30T23:35:00.744Z |
| A | 402 | 366 | POST | clean | nodeproxy-production.up.railway.app/agent-lock | 1000 -> 0x8E57BFDE... | 1000 -> 0x8E57BFDE... (eip155:8453) | 2026-12-30T23:35:01.635Z |
| C | 402 | 505 | GET | PRICE_DRIFT | api.marketintelligenceapi.com/api/v1/markets/funding-rates | 100000 -> 0x48d5A78d... | 50000 -> 0x48d5A78d... (eip155:8453) | 2026-12-30T23:35:02.202Z |
| A | 402 | 680 | POST | clean | agentsvc.io/api/v1/proxy/weather | 2000 -> 0x622efA6C... | 2000 -> 0x622efA6C... (eip155:8453) | 2026-12-30T23:35:02.908Z |
| A | 402 | 380 | POST | clean | israel-counterparty-intelligence.vercel.app/v1/company-changes/mainnet | 10000 -> 0xa0A3BB49... | 10000 -> 0xa0A3BB49... (eip155:8453) | 2026-12-30T23:35:03.789Z |
| A | 402 | 297 | POST | clean | scrapecheck.fly.dev/verify-xml | 2000 -> 0x455F20eC... | 2000 -> 0x455F20eC... (eip155:8453) | 2026-12-30T23:35:04.370Z |
| A | 402 | 547 | POST | clean | api.24klabs.ai/api/v1/uuid-ulid-gen | 1000 -> 0xe73D86f1... | 1000 -> 0xe73D86f1... (eip155:8453) | 2026-12-30T23:35:04.867Z |
| A | 402 | 212 | GET | clean | api.signalis.dev/v1/pulse/narratives | 10000 -> 0xf444abc5... | 10000 -> 0xf444abc5... (eip155:8453) | 2026-12-30T23:35:05.616Z |
| A | 402 | 236 | GET | clean | headlessoracle.com/v5/status/x402 | 1000 -> 0x26D4Ffe9... | 1000 -> 0x26D4Ffe9... (eip155:8453) | 2026-12-30T23:35:06.027Z |
| A | 402 | 284 | GET | clean | api.reloadpi.com/api/catalog/topups/regions | 1000 -> 0x8a598A28... | 1000 -> 0x8a598A28... (eip155:8453) | 2026-12-30T23:35:06.464Z |
| A | 402 | 249 | GET | clean | bunnvault.xyz/api/vault/apy | 5000 -> 0xcDd5CB6a... | 5000 -> 0xcDd5CB6a... (eip155:8453) | 2026-12-30T23:35:06.949Z |
| A | 402 | 218 | GET | clean | chainverdict.xyz/v1/data/block | 1000 -> 0xAe2634E7... | 1000 -> 0xAe2634E7... (eip155:8453) | 2026-12-30T23:35:07.399Z |
| A | 402 | 686 | POST | clean | forensik.halowerk.com/v1/dusting-attack-monitor | 1000 -> 0x2880EdfF... | 1000 -> 0x2880EdfF... (eip155:8453) | 2026-12-30T23:35:07.818Z |
| A | 402 | 685 | POST | clean | datoka-agent.bhazarstudio.workers.dev/v1/operations/issue_agent_receipt | 2000 -> 0x4a7A972F... | 2000 -> 0x4a7A972F... (eip155:8453) | 2026-12-30T23:35:08.706Z |
| F | 401 | 99 | GET | DEAD | api.getanyapi.com/v1/run/tiktok.search_keyword | 1400 -> 0x754BD2A6... | http 401 | 2026-12-30T23:35:09.594Z |
| A | 402 | 178 | GET | clean | x402-niche-briefs.fly.dev/v1/listing-quality-teaser | 10000 -> 0x847f54ae... | 10000 -> 0x847f54ae... (eip155:8453) | 2026-12-30T23:35:09.893Z |
| A | 402 | 226 | GET | clean | x402-markettwits-news.onrender.com/alerts/fx | 1500 -> 0x2c257EE7... | 1500 -> 0x2c257EE7... (eip155:8453) | 2026-12-30T23:35:10.272Z |
| A | 402 | 540 | POST | clean | image.kagurazaka.dev/v1/resize | 3000 -> 0xF1643BD0... | 3000 -> 0xF1643BD0... (eip155:8453) | 2026-12-30T23:35:10.699Z |
| A | 402 | 134 | POST | clean | sec-filings.mick8511.workers.dev/lookup | 2000 -> 0x6f762720... | 2000 -> 0x6f762720... (eip155:8453) | 2026-12-30T23:35:11.440Z |
| A | 402 | 476 | GET | clean | freetier-agent-api.pages.dev/api/agent-tools | 1000 -> 0x165Eb3dC... | 1000 -> 0x165Eb3dC... (eip155:8453) | 2026-12-30T23:35:11.776Z |
| C | 402 | 451 | POST | PRICE_DRIFT | agensi.opendata.best/s/sportsbet-com-au/v1/racing | 2000 -> 0x5aDEcdcD... | 6000 -> 0x5aDEcdcD... (eip155:8453) | 2026-12-30T23:35:12.453Z |
| C | 402 | 1207 | POST | PAYEE_MISMATCH | agent.chiemgaufilms.com/api/v1/us-market-size | 20000 -> 0x88c4de5f... | 20000 -> 0xe6a2dDdB... (eip155:8453) | 2026-12-30T23:35:16.487Z |
| C | 402 | 105 | GET | PRICE_DRIFT | aipaygen.com/v1/translate | 1000 -> 0xebA22e8C... | 3000 -> 0xebA22e8C... (eip155:8453) | 2026-12-30T23:35:17.968Z |
| A | 402 | 241 | GET | clean | api.knowapi.dev/v1/data/sec-insider-trades | 3700 -> 0x9ba747ba... | 3700 -> 0x9ba747ba... (eip155:8453) | 2026-12-30T23:35:18.854Z |
| C | 402 | 953 | POST | PAYEE_MISMATCH | api.vextorium.com/v1/spain-geocode | 10000 -> 0xb9f06D27... | 10000 -> 0x9b9B3F22... (eip155:8453) | 2026-12-30T23:35:19.782Z |
| A | 402 | 423 | GET | clean | app.mihenkai.com/x402/pay/kol/:handle | 100000 -> 0x845B9cff... | 100000 -> 0x845B9cff... (eip155:8453) | 2026-12-30T23:35:21.702Z |
| C | 402 | 1407 | POST | PRICE_DRIFT | ask.singitai.app/v1/models/abliteration-abliterated-model-large-v2/chat | 3365 -> 0xC23d1Dc0... | 2460 -> 0xC23d1Dc0... (eip155:8453) | 2026-12-30T23:35:22.397Z |
| C | 402 | 625 | POST | PRICE_DRIFT | www.gero.uz/api/x402/verify_loan_payment | 10000 -> 0x4B9b5493... | 50000 -> 0x4B9b5493... (eip155:8453) | 2026-12-30T23:35:24.611Z |
| C | 402 | 1276 | GET | PRICE_DRIFT | ledgerproofhq.io/api/lain/live/solana-token-check | 10000 -> 0x519671b5... | 18000 -> 0x519671b5... (eip155:8453) | 2026-12-30T23:35:25.507Z |
| C | 402 | 465 | POST | PAYEE_MISMATCH | list-smith-production.up.railway.app/v1/fix | 100000 -> 0x4e31ec77... | 100000 -> 0xb33552AD... (eip155:8453) | 2026-12-30T23:35:27.122Z |
| C | 402 | 165 | GET | PRICE_DRIFT | api.gadgethumans.com/analyze-url | 2000 -> 0xe6C34b8E... | 10000 -> 0xe6C34b8E... (eip155:8453) | 2026-12-30T23:35:28.167Z |
| A | 402 | 646 | POST | clean | astrayaoracle.com/api/x402/v1/dating/viral-compatibility-card | 10000 -> 0xa96e589b... | 10000 -> 0xa96e589b... (eip155:8453) | 2026-12-30T23:35:29.084Z |
| A | 402 | 367 | POST | clean | barcode-pass.apikeg.com/v1/generate-label-sheet | 16000 -> 0x41e99160... | 16000 -> 0x41e99160... (eip155:8453) | 2026-12-30T23:35:32.367Z |
| C | 402 | 261 | POST | PRICE_DRIFT | beggar-bot-demand.beggarbot.workers.dev/v1/x402check | 20000 -> 0x719227f3... | 5000 -> 0x719227f3... (eip155:8453) | 2026-12-30T23:35:33.529Z |
| A | 402 | 274 | POST | clean | www.gethandora.com/x402/ask | 10000 -> 0x552faDE0... | 10000 -> 0x552faDE0... (eip155:8453) | 2026-12-30T23:35:34.344Z |
| C | 402 | 401 | POST | PRICE_DRIFT | invinoveritas.dev/markets/act | 49875 -> 0x161DbdD7... | 52500 -> 0x161DbdD7... (eip155:8453) | 2026-12-30T23:35:35.322Z |
| A | 402 | 747 | POST | clean | marvelous-turbo-tabs.replit.app/v1/seattle/volleyball | 10000 -> 0xf554a121... | 10000 -> 0xf554a121... (eip155:8453) | 2026-12-30T23:35:36.091Z |
| C | 402 | 540 | GET | PRICE_DRIFT | www.octio.xyz/v1/markets/rsi | 10000 -> 0x3c7022c4... | 3000 -> 0x3c7022c4... (eip155:8453) | 2026-12-30T23:35:37.151Z |
| C | 402 | 923 | POST | PRICE_DRIFT | radarbg.com/x402/domain-intel | 3000 -> 0x65A9f1d6... | 4000 -> 0x65A9f1d6... (eip155:8453) | 2026-12-30T23:35:38.306Z |
| A | 402 | 263 | POST | clean | sheet-sql.apikeg.com/v1/query-tabular-data | 10015 -> 0x41e99160... | 10015 -> 0x41e99160... (eip155:8453) | 2026-12-30T23:35:40.968Z |

Probe window: 2026-12-30T23:32:13.042Z -> 2026-12-30T23:35:40.968Z. Rows marked `source: warm-lead` are endpoints the Correctness Bureau emailed; every row carries its own `probed_at`.

Generated by `probe.mjs` / `rebuild.mjs`. Raw rows in `ledger.jsonl`, counters in `summary.json`.

Index by RAEN — https://shipgate402.fly.dev/services.html
