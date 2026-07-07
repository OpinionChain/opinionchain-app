// OpinionChain seed script — populate the contract with topics.
//
//   node scripts/seed.js [path/to/topics.json]
//
// Reads a JSON file shaped like:
//   [
//     { "title": "Best chain for polling?", "options": ["Stellar", "Ethereum"] },
//     ...
//   ]
//
// For each entry it calls create_topic ON-CHAIN (a real, signed transaction),
// but ONLY for titles that don't already exist — so re-running the script is
// safe and won't create duplicates. It first reads every existing topic and
// builds a set of titles to check against.
//
// Resilience: if one topic fails, the error is logged and the run CONTINUES
// with the rest; a summary at the end reports how many succeeded/failed/skipped
// and lists every failure. A short delay between transactions avoids tripping
// Horizon/Soroban RPC rate limits.
//
// NOTE: one write transaction per new topic. Seeding 120 topics = up to 120
// transactions. Run deliberately.

import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { config } from "../src/config.js";
import { getAllTopics, createTopic } from "../src/stellar.js";

// Default data file: backend/data/topics.json (override via CLI arg).
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_DATA = path.join(__dirname, "..", "data", "topics.json");

// Delay between transactions (ms) to stay under RPC/Horizon rate limits.
// Override with SEED_DELAY_MS. 1500ms is gentle and safe for a 120-item run.
const DELAY_MS = Number(process.env.SEED_DELAY_MS) || 1500;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Load and validate the topics JSON file. */
async function loadSeedFile(filePath) {
  let raw;
  try {
    raw = await readFile(filePath, "utf8");
  } catch (err) {
    throw new Error(`could not read seed file ${filePath}: ${err.message}`);
  }

  let data;
  try {
    data = JSON.parse(raw);
  } catch (err) {
    throw new Error(`seed file is not valid JSON: ${err.message}`);
  }

  if (!Array.isArray(data)) {
    throw new Error("seed file must be a JSON array of { title, options }");
  }

  // Validate every entry up front so a malformed file fails BEFORE we send any
  // transactions (rather than discovering it 50 topics in).
  data.forEach((t, i) => {
    if (!t || typeof t.title !== "string" || !Array.isArray(t.options)) {
      throw new Error(`entry ${i} must have a string title and options array`);
    }
    if (t.options.length < 2) {
      throw new Error(`entry ${i} ("${t.title}") needs at least 2 options`);
    }
    if (t.options.some((o) => typeof o !== "string" || !o.trim())) {
      throw new Error(`entry ${i} ("${t.title}") has an empty/non-string option`);
    }
  });

  return data;
}

async function main() {
  const filePath = process.argv[2] || DEFAULT_DATA;
  console.log(`Seeding from: ${filePath}`);
  console.log(`Contract:     ${config.contractId} (${config.network})`);
  console.log(`Signer:       ${config.source}`);
  console.log(`Delay/tx:     ${DELAY_MS}ms\n`);

  const desired = await loadSeedFile(filePath);
  console.log(`Loaded ${desired.length} topic(s) from file.`);

  // Read what's already on-chain so we can skip duplicates by title.
  console.log("Reading existing topics from the contract...");
  const existing = await getAllTopics();
  const existingTitles = new Set(existing.map((t) => t.title));
  console.log(`Found ${existing.length} existing topic(s) on-chain.\n`);

  let created = 0;
  let skipped = 0;
  const failures = []; // { index, title, error }

  for (const [i, topic] of desired.entries()) {
    const n = i + 1;
    const label = `${n}/${desired.length}: ${topic.title}`;

    // Skip anything already on-chain (idempotent re-runs).
    if (existingTitles.has(topic.title)) {
      console.log(`Skipping topic ${label} ... already on-chain`);
      skipped++;
      continue;
    }

    process.stdout.write(`Seeding topic ${label} ... `);
    try {
      const id = await createTopic(topic.title, topic.options);
      // Track the title so a duplicate later in the same file is also skipped.
      existingTitles.add(topic.title);
      created++;
      console.log(`done (id ${id})`);
    } catch (err) {
      // Log and CONTINUE — one bad topic must not abort the whole run.
      failures.push({ index: n, title: topic.title, error: err.message });
      console.log(`FAILED: ${err.message}`);
    }

    // Pace ourselves between transactions (skip the wait after the last one).
    if (n < desired.length) await sleep(DELAY_MS);
  }

  // ---- Summary ----
  console.log("\n" + "=".repeat(52));
  console.log("Seed complete.");
  console.log(`  Created: ${created}`);
  console.log(`  Skipped: ${skipped} (already on-chain)`);
  console.log(`  Failed:  ${failures.length}`);
  if (failures.length > 0) {
    console.log("\nFailures:");
    for (const f of failures) {
      console.log(`  - [${f.index}] "${f.title}": ${f.error}`);
    }
    console.log(
      "\nRe-running the script will retry only the failed/missing ones " +
        "(existing titles are skipped)."
    );
  }
  console.log("=".repeat(52));

  // Non-zero exit if anything failed, so CI/automation can notice.
  process.exitCode = failures.length > 0 ? 1 : 0;
}

main().catch((err) => {
  console.error(`\nSeed aborted before completion: ${err.message}`);
  process.exit(1);
});
