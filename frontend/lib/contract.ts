// Soroban contract calls from the browser.
//
// Flow for a state-changing call (like vote):
//   1. Build a TransactionBuilder op invoking the contract method.
//   2. prepareTransaction() — this SIMULATES the call against the RPC, which
//      also fills in Soroban auth + resource fees. Importantly, if the contract
//      panics (e.g. "already voted"), the simulation fails HERE, before we ever
//      sign or submit — so that's one place the already-voted error surfaces.
//   3. Sign the prepared XDR with Freighter (via the wallet context callback).
//   4. sendTransaction() then poll getTransaction() until SUCCESS/FAILED,
//      because submitted Soroban txs are not confirmed instantly.

import {
  rpc,
  Contract,
  TransactionBuilder,
  Address,
  nativeToScVal,
  scValToNative,
  BASE_FEE,
  xdr,
} from "@stellar/stellar-sdk";
import { CONTRACT_ID, NETWORK_PASSPHRASE, RPC_URL } from "./network";

/** Signs a base64 tx XDR and returns the signed XDR. Provided by wallet ctx. */
export type SignXdr = (xdr: string) => Promise<string>;

const server = new rpc.Server(RPC_URL);

const CONFIRM_TIMEOUT_MS = 30_000;
const POLL_INTERVAL_MS = 1_000;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Invoke a contract method that changes state. Returns the decoded return
 * value (or null for methods that return nothing). Throws on any failure —
 * simulation, signing, submission, or an on-chain FAILED status.
 */
async function invokeContract(opts: {
  method: string;
  args: xdr.ScVal[];
  publicKey: string;
  signXdr: SignXdr;
}): Promise<unknown> {
  const { method, args, publicKey, signXdr } = opts;

  // Source account = the voter. Because source == the address being authorized,
  // signing the transaction itself satisfies the contract's require_auth().
  const account = await server.getAccount(publicKey);
  const contract = new Contract(CONTRACT_ID);

  const built = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(30)
    .build();

  // Simulate + assemble. Throws if the contract panics during simulation.
  const prepared = await server.prepareTransaction(built);

  // Freighter signs the prepared XDR.
  const signedXdr = await signXdr(prepared.toXDR());
  const signedTx = TransactionBuilder.fromXDR(signedXdr, NETWORK_PASSPHRASE);

  // Submit.
  const sent = await server.sendTransaction(signedTx);
  if (sent.status === "ERROR") {
    throw new Error(
      `Transaction rejected on submission: ${JSON.stringify(sent.errorResult ?? sent.status)}`
    );
  }

  // Poll until the network confirms (or we time out).
  const hash = sent.hash;
  const start = Date.now();
  let result = await server.getTransaction(hash);
  while (result.status === "NOT_FOUND") {
    if (Date.now() - start > CONFIRM_TIMEOUT_MS) {
      throw new Error("Timed out waiting for the transaction to confirm.");
    }
    await sleep(POLL_INTERVAL_MS);
    result = await server.getTransaction(hash);
  }

  if (result.status === "FAILED") {
    throw new Error(
      `Transaction failed on-chain: ${JSON.stringify(result.resultXdr ?? "unknown")}`
    );
  }

  // SUCCESS — decode the return value if the method produced one.
  return result.returnValue ? scValToNative(result.returnValue) : null;
}

/**
 * Cast a vote: vote(topic_id: u32, option_index: u32, voter: Address).
 * Resolves when the vote is confirmed on-chain; throws otherwise.
 */
export async function submitVote(opts: {
  topicId: number;
  optionIndex: number;
  publicKey: string;
  signXdr: SignXdr;
}): Promise<void> {
  const { topicId, optionIndex, publicKey, signXdr } = opts;
  const args = [
    nativeToScVal(topicId, { type: "u32" }),
    nativeToScVal(optionIndex, { type: "u32" }),
    new Address(publicKey).toScVal(),
  ];
  await invokeContract({ method: "vote", args, publicKey, signXdr });
}

/**
 * Create a topic: create_topic(title: String, options: Vec<String>) -> u32.
 * Resolves to the new topic's id (returned by the contract) once confirmed.
 */
export async function submitCreateTopic(opts: {
  title: string;
  options: string[];
  publicKey: string;
  signXdr: SignXdr;
}): Promise<number> {
  const { title, options, publicKey, signXdr } = opts;
  const args = [
    nativeToScVal(title, { type: "string" }),
    // Vec<String>: build the vector explicitly so each element is an scvString.
    xdr.ScVal.scvVec(options.map((o) => nativeToScVal(o, { type: "string" }))),
  ];
  const result = await invokeContract({
    method: "create_topic",
    args,
    publicKey,
    signXdr,
  });
  return Number(result);
}

/** Flatten any thrown value into a searchable string. */
function errString(err: unknown): string {
  if (!err) return "";
  if (typeof err === "string") return err;
  if (err instanceof Error) return `${err.message} ${err.stack ?? ""}`;
  try {
    return JSON.stringify(err);
  } catch {
    return String(err);
  }
}

/**
 * Detect the contract's "already voted" rejection.
 *
 * In the deployed release WASM (panic=abort, symbols stripped), the panic has
 * no readable text — it surfaces as a WasmVm trap (Error(WasmVm, InvalidAction)
 * / "VM call trapped: UnreachableCodeReached"), documented in NOTES.md. From a
 * valid topic page the only user-triggerable trap in vote() is the duplicate
 * vote (topic exists and the option index is always in range), so we treat a
 * vote-time trap as "already voted". We also match the readable text in case a
 * debug build is ever used.
 */
export function isAlreadyVotedError(err: unknown): boolean {
  const s = errString(err);
  return (
    /already voted/i.test(s) ||
    /WasmVm/i.test(s) ||
    /InvalidAction/i.test(s) ||
    /UnreachableCodeReached/i.test(s) ||
    /trapped/i.test(s)
  );
}

/** An honest, non-scary message for failures that aren't "already voted". */
export function describeTxError(err: unknown): string {
  const s = errString(err);
  if (/User declined|reject|denied/i.test(s)) {
    return "You declined the signature in Freighter.";
  }
  if (/Timed out/i.test(s)) {
    return "The transaction is taking longer than expected to confirm. Check back shortly.";
  }
  if (/getAccount|not found|Account/i.test(s) && /fund/i.test(s)) {
    return "Your account isn’t funded on testnet. Fund it with Friendbot and try again.";
  }
  if (/network/i.test(s) && /passphrase|mismatch/i.test(s)) {
    return "Freighter is on the wrong network. Switch to testnet and try again.";
  }
  return "Something went wrong submitting your vote. Please try again.";
}
