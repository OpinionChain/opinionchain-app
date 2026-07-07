// Central configuration for the OpinionChain backend.
//
// Everything is overridable via environment variables so the same code runs
// against different deployments without edits. The defaults point at the
// contract we deployed to Stellar testnet (see ../../NOTES.md).

export const config = {
  // The deployed OpinionChain contract.
  contractId:
    process.env.CONTRACT_ID ||
    "CBRIDOVCUTBMBP6AXD3PKW5F42UIAY6FXZWHOW3U4N7TYNZOBVXIFNZP",

  // Stellar network passphrase alias as known to the stellar CLI.
  network: process.env.STELLAR_NETWORK || "testnet",

  // The stellar CLI identity used to SIGN write transactions (seeding).
  // Reads are simulations, but the CLI still needs a --source to build them.
  source: process.env.STELLAR_SOURCE || "opinionchain-deployer",

  // Path to the stellar CLI binary. 'stellar' is resolved on PATH by default;
  // override if it lives somewhere unusual.
  stellarBin: process.env.STELLAR_BIN || "stellar",

  // HTTP port for this API. 3001 keeps it clear of the frontend's 3000.
  port: Number(process.env.PORT) || 3001,

  // How long (ms) to serve cached topic data before re-reading the contract.
  cacheTtlMs: Number(process.env.CACHE_TTL_MS) || 30_000,

  // Max concurrent stellar CLI calls when reading many topics at once.
  // Keeps us from spawning 100+ processes simultaneously during a refresh.
  readConcurrency: Number(process.env.READ_CONCURRENCY) || 8,
};
