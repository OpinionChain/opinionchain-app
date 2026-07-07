# OpinionChain — Working Notes

A scratchpad for important values so nothing gets lost between steps.

## Toolchain (verified at scaffold time)

- Rust: `rustc 1.96.0` / `cargo 1.96.0`
- WASM target: `wasm32-unknown-unknown` (installed)
- Stellar CLI: `stellar 27.0.0` (the `soroban` CLI is now merged into `stellar`)
- Node: `v24.15.0` / npm `11.12.1`
- Next.js: `16.2.10` (bumped from 15.3.0 — 15.x flagged CVE-2025-66478; patched via `next@latest`)

## Deployed / on-chain values

| Key                     | Value | Notes |
| ----------------------- | ----- | ----- |
| Deployed contract ID    | `CBRIDOVCUTBMBP6AXD3PKW5F42UIAY6FXZWHOW3U4N7TYNZOBVXIFNZP` | From `stellar contract deploy` |
| Deployer account address | `GAKLQ4LKNMQXHWNOPPRQBCP5WBFVHLICFC4EMIMRBNTEK2R2JPWOE3FV` | stellar CLI identity alias `opinionchain-deployer` |
| Deployer secret key      | stored in `~/.config/stellar/identity/opinionchain-deployer.toml` | ⚠️ keep out of git; funded via Friendbot (10,000 XLM) |
| Contract WASM hash      | `30a0a0b3b4f70b948b95aceef7092c52e062bb4347dec55da2270cf886456bc2` | From `stellar contract install`/deploy |
| Network                 | Testnet | Deployed **2026-07-06**. RPC: https://soroban-testnet.stellar.org |
| Deploy tx               | `66852d423fe5ccadb57278fdc0a7fd9573554eef911d876b691613267a82f930` | [explorer](https://stellar.expert/explorer/testnet/tx/66852d423fe5ccadb57278fdc0a7fd9573554eef911d876b691613267a82f930) |
| Sanity-check topic (id 0) | "Best chain for polling?" → [Stellar, Ethereum, Solana] | Created on-chain to verify persistence; tx `4a817c7e…` |
| Sanity-check topic (id 1) | "Favorite testnet feature?" → [Friendbot, Soroban, Low fees] | Full vote flow verified **2026-07-06** (see below) |

### Vote sanity check (2026-07-06, existing contract — no redeploy)

Ran against `CBRIDOVC…FNZP`. No new keypair or duplicate instance created (contract was already live from earlier today).

1. `create_topic` → returned id `1` (tx `bf3605c7…`)
2. `vote(topic 1, option 1, deployer)` → succeeded (tx `69a2a53b…`)
3. `vote(topic 1, option 0, same address)` → **correctly rejected** — HostError `WasmVm, InvalidAction` (the "already voted" panic; release wasm traps rather than printing the message)
4. `get_topic_count` → `2`
5. `get_topic(1)` → `["Favorite testnet feature?", ["Friendbot","Soroban","Low fees"], [0,1,0]]` — the one accepted vote persisted on option 1; the rejected double-vote did **not** increment.

## Backend

| Key      | Value | Notes |
| -------- | ----- | ----- |
| API port | `3001` | Node built-in `http`, no framework. Keeps clear of frontend's 3000. Override via `PORT` env. |
| Contract access | stellar CLI via `child_process` | Chosen over Node SDK for reliability + zero deps in this env |
| Cache TTL | 30s | In-memory, `GET /api/topics`. Override via `CACHE_TTL_MS` |
| Seed script | `backend/scripts/seed.js` | Written, **not yet run**. Idempotent (dedupes by title). Reads `backend/data/topics.json` |

## Frontend

| Key      | Value | Notes |
| -------- | ----- | ----- |
| Dev port | 3000  | Next.js default |
| Wallet SDK | `@stellar/freighter-api@6.0.1` | Methods on the **default export** (`requestAccess`/`getAddress`→`{address,error}`, `isConnected`→`{isConnected}`, `signTransaction(xdr,{networkPassphrase,address})`→`{signedTxXdr}`) |
| Contract SDK | `@stellar/stellar-sdk@16.0.1` | `rpc.Server`, `Contract`, `TransactionBuilder`, `nativeToScVal`. Network passphrase `Test SDF Network ; September 2015` |
| Icons | `lucide-react@1.23.0` | Keyword→icon badge mapping in `lib/topicIcon.tsx` |
| Vote tx | **Phase 2b DONE** | `lib/contract.ts` builds→prepares(simulate)→Freighter signs→submits→polls. Already-voted trap classified via `isAlreadyVotedError`. Verified headlessly vs live testnet: topic 1 (voted) traps + classifier=true; topic 0 (unvoted) simulates OK |
| create_topic tx | **Phase 2c DONE** | `/create` page: wallet-gated form, dynamic 2–6 options, validation (empty/dupe/min-2). Same prepare→sign→submit→poll path. Encoding verified via live simulation (predicted next id = 2). Shows new topic id + link on success |
