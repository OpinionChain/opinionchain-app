# OpinionChain

**Tamper-proof, on-chain polling for anyone with a Stellar wallet.**

OpinionChain lets anyone post a question with two or more options and lets people vote once each — no accounts, no passwords, no backend database that could be quietly edited. Every topic, every vote, and every tally lives on a [Soroban](https://developers.stellar.org/docs/build/smart-contracts) smart contract on the Stellar network, so results are verifiable by anyone, not just trusted because "the server says so."

**Live on Stellar Testnet:** `CBRIDOVCUTBMBP6AXD3PKW5F42UIAY6FXZWHOW3U4N7TYNZOBVXIFNZP`

---

## Why this exists

Most polling and voting tools — Twitter polls, Google Forms, Slido — store results in a private database. The operator can edit them, and users have to just trust that they didn't. That's fine for low-stakes stuff, but it breaks down anywhere the *integrity* of the count actually matters: community governance votes, open-source maintainer decisions, DAOs, or just settling an argument where someone doesn't trust the other side to count fairly.

OpinionChain removes the "trust me" step. The contract enforces:
- **One vote per wallet per topic** — encoded in contract state, not application logic
- **Immutable results** — once a vote lands on-chain, it can't be edited or deleted by anyone, including the OpinionChain team
- **Public verifiability** — anyone can independently query the contract and get the same answer the frontend shows, without trusting OpinionChain's servers at all

## What's built

| Layer | Status | Details |
|---|---|---|
| **Smart contract** | ✅ Live on testnet | Rust/Soroban contract with `create_topic`, `vote`, `get_topic`, `get_results`, `get_topic_count`. 7 unit tests passing. Deployed and verified with real transactions (topic creation, voting, and double-vote rejection all confirmed on-chain). |
| **Backend** | ✅ Working | Lightweight Node service that reads contract state and serves it via `/api/topics`, with short-lived caching to keep the frontend snappy without hammering the RPC. |
| **Frontend** | ✅ Working | Next.js + Tailwind app: homepage listing live topics, topic detail pages with real-time results, Freighter wallet connect, and a `/create` page for posting new topics — all wired directly to the deployed contract (prepare → sign via Freighter → submit → poll for confirmation). |
| **Seed data** | ✅ 120 starter topics | A mix of dev/tech, culture, and general-interest questions seeded directly on-chain via a real transaction per topic (not faked or pre-loaded into a database). |

Nothing here is mocked. Every claim above — contract deployment, voting, double-vote rejection, topic creation — was verified against live testnet transactions, not just local tests.

## How it works

1. **Connect** a Stellar wallet (Freighter) — no signup, no email, no password.
2. **Create a topic**: post a question and 2–6 answer options. This calls `create_topic` on the contract and costs a small testnet transaction fee.
3. **Vote**: pick an option. The frontend builds a `vote` contract call, you approve it in Freighter, and it's submitted and confirmed on-chain. Trying to vote twice on the same topic is rejected by the contract itself — not a frontend check that could be bypassed.
4. **Results**: tallies are read live from the contract via `get_results` — what you see is exactly what's stored on-chain, refreshed after every vote.

## Tech stack

- **Contract**: Rust, Soroban SDK, deployed to Stellar Testnet
- **Backend**: Node.js (no framework dependencies), reads chain state via the Stellar CLI/RPC
- **Frontend**: Next.js, TypeScript, Tailwind CSS
- **Wallet**: Freighter (`@stellar/freighter-api`), `@stellar/stellar-sdk` for building and submitting transactions

## Running it locally

```bash
# Contract (already deployed to testnet — this just runs the local test suite)
cd contract
cargo test

# Backend
cd backend
npm install
node src/index.js   # serves /api/topics on :3001

# Frontend
cd frontend
npm install
npm run dev          # localhost:3000
```

You'll need [Freighter](https://www.freighter.app/) installed and set to **Testnet**, with a funded testnet account (use [Friendbot](https://friendbot.stellar.org/) to fund one for free).

## Contract reference

Deployed contract ID: `CBRIDOVCUTBMBP6AXD3PKW5F42UIAY6FXZWHOW3U4N7TYNZOBVXIFNZP` (Testnet)

| Method | Description |
|---|---|
| `create_topic(title, options)` | Creates a new topic, returns its `topic_id` |
| `vote(topic_id, option_index, voter)` | Casts a vote; fails if `voter` has already voted on this topic |
| `get_topic(topic_id)` | Returns the topic's title, options, and current tallies |
| `get_results(topic_id)` | Returns just the vote tallies for a topic |
| `get_topic_count()` | Returns the total number of topics created |

## What's next

- Governance-style topics (e.g. maintainer decisions, feature prioritization) as a first-class use case, not just general polling
- Optional topic categories/tags for discovery as the topic count grows
- Exploring weighted voting for specific governance contexts (e.g. token-weighted or reputation-weighted), while keeping the default one-wallet-one-vote model as-is

## License

MIT
