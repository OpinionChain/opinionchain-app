// API client for the OpinionChain backend (read-only cache over the contract).
//
// The base URL is overridable so the same build can point at a deployed API;
// it defaults to the local backend on port 3001.

export interface Topic {
  id: number;
  title: string;
  options: string[];
  vote_counts: number[];
}

export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:3001";

/** Total votes cast across all options of a topic. */
export function totalVotes(topic: Topic): number {
  return topic.vote_counts.reduce((sum, n) => sum + n, 0);
}

/** Fetch every topic. `cache: no-store` so we always get the backend's latest. */
export async function fetchTopics(): Promise<Topic[]> {
  const res = await fetch(`${API_BASE}/api/topics`, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Failed to load topics (HTTP ${res.status})`);
  }
  return res.json();
}

/** Fetch a single topic by id. Returns null on 404. */
export async function fetchTopic(id: number): Promise<Topic | null> {
  const res = await fetch(`${API_BASE}/api/topics/${id}`, {
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`Failed to load topic ${id} (HTTP ${res.status})`);
  }
  return res.json();
}
