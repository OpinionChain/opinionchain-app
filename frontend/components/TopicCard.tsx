import Link from "next/link";
import { Topic, totalVotes } from "@/lib/api";
import { topicIcon } from "@/lib/topicIcon";

/** Index of the option with the most votes (ties → first). */
function leadingOption(topic: Topic): number {
  let best = 0;
  for (let i = 1; i < topic.vote_counts.length; i++) {
    if (topic.vote_counts[i] > topic.vote_counts[best]) best = i;
  }
  return best;
}

/**
 * A single topic on the homepage grid. Frosted-glass panel with a gradient
 * icon badge (chosen from the title), the title, and a compact preview bar
 * for the current front-runner.
 */
export function TopicCard({ topic }: { topic: Topic }) {
  const total = totalVotes(topic);
  const lead = leadingOption(topic);
  const leadPct = total > 0 ? Math.round((topic.vote_counts[lead] / total) * 100) : 0;
  const { Icon, gradient } = topicIcon(topic.title);

  return (
    <Link
      href={`/topics/${topic.id}`}
      className="group glass-panel flex flex-col gap-4 rounded-3xl border border-black/[0.06] p-5 transition-all duration-300 hover:-translate-y-1 hover:border-brand-500/40 hover:shadow-2xl hover:shadow-brand-500/15 dark:border-white/[0.08]"
    >
      {/* Top row: gradient icon badge + meta */}
      <div className="flex items-center justify-between">
        <span
          className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br ${gradient} text-white shadow-lg shadow-black/10 ring-1 ring-white/25 transition-transform duration-300 group-hover:scale-105`}
        >
          <Icon size={22} strokeWidth={2} aria-hidden />
        </span>
        <div className="flex items-center gap-2 text-xs font-medium text-muted">
          <span className="rounded-md bg-surface-2/70 px-2 py-0.5">#{topic.id}</span>
          <span>{topic.options.length} options</span>
        </div>
      </div>

      {/* Title */}
      <h3 className="line-clamp-2 text-lg font-semibold leading-snug text-foreground transition-colors group-hover:text-brand-500">
        {topic.title}
      </h3>

      {/* Front-runner preview */}
      <div className="mt-auto space-y-2">
        <div className="flex items-center justify-between text-xs text-muted">
          <span className="truncate pr-2">
            {total > 0 ? (
              <>
                Leading:{" "}
                <span className="font-medium text-foreground">
                  {topic.options[lead]}
                </span>
              </>
            ) : (
              "No votes yet"
            )}
          </span>
          {total > 0 && <span className="tabular-nums">{leadPct}%</span>}
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-surface-2/80">
          <div
            className="h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-400 transition-all duration-500"
            style={{ width: `${leadPct}%` }}
          />
        </div>
        <div className="pt-0.5 text-xs font-medium text-muted">
          {total} {total === 1 ? "vote" : "votes"}
        </div>
      </div>
    </Link>
  );
}
