"use client";

import { useMemo, useState } from "react";
import { Topic } from "@/lib/api";
import { TopicCard } from "./TopicCard";

/**
 * Client island for the homepage: takes the server-fetched topics and adds a
 * live search filter over titles. Rendering the cards here keeps the initial
 * HTML populated (good for first paint) while search stays instant/client-side.
 */
export function TopicsExplorer({ topics }: { topics: Topic[] }) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return topics;
    return topics.filter((t) => t.title.toLowerCase().includes(q));
  }, [query, topics]);

  return (
    <div className="space-y-6">
      <div className="relative">
        <SearchIcon />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search topics…"
          className="glass-panel w-full rounded-2xl border border-black/[0.06] py-3 pl-11 pr-4 text-sm text-foreground outline-none transition-all placeholder:text-muted focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-white/[0.08]"
        />
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border py-16 text-center text-sm text-muted">
          {topics.length === 0
            ? "No topics yet. Be the first to create one."
            : `No topics match “${query}”.`}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((topic) => (
            <TopicCard key={topic.id} topic={topic} />
          ))}
        </div>
      )}
    </div>
  );
}

function SearchIcon() {
  return (
    <svg
      className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}
