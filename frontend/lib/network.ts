// Stellar / Soroban network constants for the OpinionChain frontend.
// These are public values (contract address, network passphrase, RPC URL) and
// safe to ship to the browser.

export const CONTRACT_ID =
  "CBRIDOVCUTBMBP6AXD3PKW5F42UIAY6FXZWHOW3U4N7TYNZOBVXIFNZP";

/** Testnet passphrase — must match what Freighter is set to for signing. */
export const NETWORK_PASSPHRASE = "Test SDF Network ; September 2015";

/** Public Soroban RPC endpoint for testnet. */
export const RPC_URL = "https://soroban-testnet.stellar.org";

/** Freighter's network name for testnet (used to check the user is on testnet). */
export const NETWORK = "TESTNET";
