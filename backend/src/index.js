// OpinionChain backend — HTTP API server.
//
// Read-only API over the deployed Soroban contract. Results are cached in
// memory (see cache.js) so bursts of frontend traffic don't hammer the chain.
// Built on Node's native http module — no web framework, no dependencies.
//
// Endpoints:
//   GET /api/topics       -> [{ id, title, options, vote_counts }, ...]
//   GET /api/topics/:id   -> { id, title, options, vote_counts }
//   GET /health           -> { ok, contractId, network }

import http from "node:http";
import { config } from "./config.js";
import { getAllTopics } from "./stellar.js";
import { getCached } from "./cache.js";

const TOPICS_CACHE_KEY = "topics";

/** Fetch all topics through the TTL cache. */
function loadTopics() {
  return getCached(TOPICS_CACHE_KEY, config.cacheTtlMs, getAllTopics);
}

/** Send a JSON response with the given status code. */
function sendJson(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json",
    // Allow the frontend (different origin/port in dev) to call us.
    "Access-Control-Allow-Origin": "*",
  });
  res.end(payload);
}

/** Route + handle a single request. */
async function handleRequest(req, res) {
  // Only GET is supported; the API is read-only.
  if (req.method !== "GET") {
    return sendJson(res, 405, { error: "method not allowed" });
  }

  // Strip any query string before matching.
  const url = new URL(req.url, `http://${req.headers.host}`);
  const path = url.pathname;

  try {
    // GET /health
    if (path === "/health") {
      return sendJson(res, 200, {
        ok: true,
        contractId: config.contractId,
        network: config.network,
      });
    }

    // GET /api/topics
    if (path === "/api/topics") {
      const topics = await loadTopics();
      return sendJson(res, 200, topics);
    }

    // GET /api/topics/:id
    const match = path.match(/^\/api\/topics\/(\d+)$/);
    if (match) {
      const id = Number(match[1]);
      // Reuse the cached list so single-topic reads are fast and consistent.
      const topics = await loadTopics();
      const topic = topics.find((t) => t.id === id);
      if (!topic) {
        return sendJson(res, 404, { error: `topic ${id} not found` });
      }
      return sendJson(res, 200, topic);
    }

    // Nothing matched.
    return sendJson(res, 404, { error: "not found" });
  } catch (err) {
    // A contract read failed (network, CLI, parse). Surface a clean 502.
    console.error(`[error] ${req.method} ${path}:`, err.message);
    return sendJson(res, 502, { error: "failed to read from contract" });
  }
}

const server = http.createServer((req, res) => {
  handleRequest(req, res).catch((err) => {
    console.error("[fatal] unhandled:", err);
    sendJson(res, 500, { error: "internal error" });
  });
});

server.listen(config.port, () => {
  console.log(`OpinionChain backend listening on http://localhost:${config.port}`);
  console.log(`  contract: ${config.contractId}`);
  console.log(`  network:  ${config.network}`);
  console.log(`  cache:    ${config.cacheTtlMs}ms`);
});
