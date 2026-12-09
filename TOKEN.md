# 41 token facts

everything below was read from public sources on **2026-12-09, between 13:11 and 13:12 ET (18:11 to 18:12 UTC)**. nothing here is a claim from the team. re-run the commands at the bottom to check it yourself, the chain may have changed since.

- mint (contract address): `ACj2VomXdK19K2HDFZWAUhmqpSCT8u9bBrdG1eHTpump`
- explorer: https://solscan.io/token/ACj2VomXdK19K2HDFZWAUhmqpSCT8u9bBrdG1eHTpump
- scanner: https://rugcheck.xyz/tokens/ACj2VomXdK19K2HDFZWAUhmqpSCT8u9bBrdG1eHTpump

## what kind of token this is

41 is a **standard Pump.fun token**. it was created and launched with Pump.fun's own tooling. **there is no custom on-chain program for 41**: no custom smart contract, no custom token logic, no vault, staking or game contract of ours. the token is a plain SPL Token-2022 mint, and the market for it is Pump.fun's own bonding-curve program (a public program run by Pump.fun, not by us).

so there is **no custom contract code to open-source or audit**. what we built is the off-chain part: the 3D lobby and the game server, and that is what this repo contains. a paid audit of a standard Pump.fun token would only audit Pump.fun's program, not anything of ours.

## the mint account

source: Solana public RPC (`https://api.mainnet-beta.solana.com`), `getAccountInfo` with `jsonParsed` encoding, and `getTokenSupply`. slot 479492645 for the mint account.

| field | value |
|---|---|
| token program | `spl-token-2022` (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) |
| mint authority | **none (null)**: no more tokens can be minted |
| freeze authority | **none (null)**: no wallet can be frozen by an authority |
| total supply | 1,000,000,000 (raw `1000000000000000`) |
| decimals | 6 |
| initialized | yes |
| name / symbol | FortyOne / 41 |
| metadata update authority | none (null) |
| token extensions present | `metadataPointer` (authority null) and `tokenMetadata` only |

RugCheck's report (source below) also lists these extensions as absent: transfer fee, transfer hook, permanent delegate, default account state, non-transferable, mint close authority, confidential transfer, pausable. it reports no risks (`risks: []`).

## bonding curve and migration status

source: `getAccountInfo` (base64) on the market account that RugCheck lists, `DYmipLGVDvJTJvm7SgHFVMyWw7su4iqpoCJvuZJtEqhg`, slot 479492904. its owner is Pump.fun's program `6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P`. decoded with the Pump.fun bonding-curve account layout:

| field | value |
|---|---|
| `complete` flag | **false**: the curve has not completed, so the token has **not migrated** to a DEX |
| real token reserves left on the curve | 767,025,142.838755 |
| real SOL reserves on the curve | 0.747184007 SOL |
| total supply recorded | 1,000,000,000 |

RugCheck also classifies the only market as `pump_fun` (the bonding curve), with no LP provider and no other market listed.

## what this page does not say

this is a list of facts, not advice. it makes no statement about price or future value, and nothing here says the token is safe. a revoked mint authority and no freeze authority describe the token's settings at the time of the check, they are not a guarantee about anything else. do your own research.

## re-run it yourself

```bash
CA=ACj2VomXdK19K2HDFZWAUhmqpSCT8u9bBrdG1eHTpump
# mint settings
curl -s https://api.mainnet-beta.solana.com -H 'content-type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"getAccountInfo","params":["'$CA'",{"encoding":"jsonParsed"}]}'
# supply
curl -s https://api.mainnet-beta.solana.com -H 'content-type: application/json' \
  -d '{"jsonrpc":"2.0","id":2,"method":"getTokenSupply","params":["'$CA'"]}'
# rugcheck
curl -s https://api.rugcheck.xyz/v1/tokens/$CA/report/summary
curl -s https://api.rugcheck.xyz/v1/tokens/$CA/report
```

