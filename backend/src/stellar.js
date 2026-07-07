// Thin wrapper around the `stellar` CLI for reading from and writing to the
// deployed OpinionChain contract.
//
// Why the CLI instead of a Node SDK? It's already installed and proven in this
// environment, needs no npm dependencies, and prints clean JSON for reads.
// We spawn it with an argument ARRAY (never a shell string) so titles with
// spaces and JSON option lists can't break quoting or be injected.

import { spawn } from "node:child_process";
import { config } from "./config.js";

/**
 * Run the stellar CLI with the given argument array.
 * Resolves with trimmed stdout on success; rejects with stderr on failure.
 *
 * The CLI prints informational lines (simulation notes, tx links) to STDERR,
 * so STDOUT contains only the actual contract return value as JSON.
 */
function runStellar(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(config.stellarBin, args, { windowsHide: true });

    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => (stdout += chunk));
    child.stderr.on("data", (chunk) => (stderr += chunk));

    child.on("error", (err) =>
      reject(new Error(`failed to launch stellar CLI: ${err.message}`))
    );

    child.on("close", (code) => {
      if (code === 0) {
        resolve(stdout.trim());
      } else {
        reject(
          new Error(
            `stellar exited ${code} for [${args.join(" ")}]\n${stderr.trim()}`
          )
        );
      }
    });
  });
}

/**
 * Base args shared by every `contract invoke` call: which contract, which
 * signer, which network. The `--` separates CLI flags from contract args.
 */
function invokeArgs(method, methodArgs = []) {
  return [
    "contract",
    "invoke",
    "--id",
    config.contractId,
    "--source",
    config.source,
    "--network",
    config.network,
    "--",
    method,
    ...methodArgs,
  ];
}

/**
 * The CLI may emit a trailing blank line or stray text; the contract's return
 * value is the last non-empty line of stdout. Parse that as JSON.
 */
function parseResult(stdout) {
  const lines = stdout.split("\n").map((l) => l.trim()).filter(Boolean);
  const last = lines[lines.length - 1];
  return JSON.parse(last);
}

/** How many topics exist on-chain. Contract returns a bare number, e.g. `2`. */
export async function getTopicCount() {
  const out = await runStellar(invokeArgs("get_topic_count"));
  return parseResult(out);
}

/**
 * Read one topic and shape it for the API.
 * The contract's get_topic returns a 3-tuple: [title, options, vote_counts].
 * We attach the id so the frontend has a stable key.
 */
export async function getTopic(id) {
  const out = await runStellar(
    invokeArgs("get_topic", ["--topic_id", String(id)])
  );
  const [title, options, vote_counts] = parseResult(out);
  return { id, title, options, vote_counts };
}

/**
 * Read every topic (ids 0 .. count-1), fetching in small concurrent batches
 * so we never spawn a huge number of CLI processes at once.
 * Returns topics sorted by id ascending.
 */
export async function getAllTopics() {
  const count = await getTopicCount();
  const ids = Array.from({ length: count }, (_, i) => i);
  const topics = await mapLimit(ids, config.readConcurrency, getTopic);
  return topics.sort((a, b) => a.id - b.id);
}

/**
 * Create a topic on-chain (a WRITE — signs and submits a real transaction).
 * Returns the new topic's id as reported by the contract.
 * Used by the seed script only; the API itself is read-only.
 */
export async function createTopic(title, options) {
  const out = await runStellar(
    invokeArgs("create_topic", [
      "--title",
      title,
      "--options",
      JSON.stringify(options),
    ])
  );
  return parseResult(out);
}

/**
 * Run `fn` over `items` with at most `limit` promises in flight at once.
 * A tiny concurrency pool — avoids pulling in a dependency for this.
 */
async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;

  async function worker() {
    while (next < items.length) {
      const index = next++;
      results[index] = await fn(items[index]);
    }
  }

  const workers = Array.from(
    { length: Math.min(limit, items.length) },
    worker
  );
  await Promise.all(workers);
  return results;
}
