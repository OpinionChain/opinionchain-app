// OpinionChain seed script — populate the contract with default topics.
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
// NOTE: This performs one write transaction per new topic. Seeding 100+ topics
// means 100+ transactions. Run deliberately, not casually.

import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { config } from "../src/config.js";
import { getAllTopics, createTopic } from "../src/stellar.js";

// Default data file: backend/data/topics.json (override via CLI arg).
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_DATA = path.join(__dirname, "..", "data", "topics.json");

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

  // Validate each entry up front so we fail before sending any transactions.
  data.forEach((t, i) => {
    if (!t || typeof t.title !== "string" || !Array.isArray(t.options)) {
      throw new Error(`entry ${i} must have a string title and options array`);
    }
    if (t.options.length < 2) {
      throw new Error(`entry ${i} ("${t.title}") needs at least 2 options`);
    }
  });

  return data;
}

async function main() {
  const filePath = process.argv[2] || DEFAULT_DATA;
  console.log(`Seeding from: ${filePath}`);
  console.log(`Contract:     ${config.contractId} (${config.network})`);
  console.log(`Signer:       ${config.source}\n`);

  const desired = await loadSeedFile(filePath);

  // Read what's already on-chain so we can skip duplicates by title.
  console.log("Reading existing topics from the contract...");
  const existing = await getAllTopics();
  const existingTitles = new Set(existing.map((t) => t.title));
  console.log(`Found ${existing.length} existing topic(s).\n`);

  let created = 0;
  let skipped = 0;

  for (const [i, topic] of desired.entries()) {
    const label = `[${i + 1}/${desired.length}] "${topic.title}"`;

    if (existingTitles.has(topic.title)) {
      console.log(`  skip   ${label} (already on-chain)`);
      skipped++;
      continue;
    }

    try {
      const id = await createTopic(topic.title, topic.options);
      console.log(`  create ${label} -> id ${id}`);
      existingTitles.add(topic.title); // guard against dupes within the file too
      created++;
    } catch (err) {
      // Stop on the first failure so a half-seeded state is obvious and we
      // don't burn through many transactions while something is broken.
      console.error(`  FAIL   ${label}: ${err.message}`);
      throw new Error("seeding aborted after a failed create_topic");
    }
  }

  console.log(`\nDone. Created ${created}, skipped ${skipped}.`);
}

main().catch((err) => {
  console.error(`\nSeed failed: ${err.message}`);
  process.exit(1);
});
