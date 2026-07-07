import { fetchTopics, totalVotes, Topic } from "@/lib/api";
import { TopicsExplorer } from "@/components/TopicsExplorer";

// Always render fresh: the backend already caches contract reads for ~30s,
// so we don't want Next layering its own stale cache on top.
export const dynamic = "force-dynamic";

function Hero({ topicCount, voteCount }: { topicCount: number; voteCount: number }) {
  return (
    <section className="bg-grid-fade -mx-5 mb-10 px-5 pb-2 pt-4 text-center">
      <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-muted">
        <span className="h-1.5 w-1.5 rounded-full bg-accent" />
        Live on Stellar testnet
      </span>
      <h1 className="mx-auto mt-5 max-w-2xl text-balance text-4xl font-bold tracking-tight sm:text-5xl">
        Opinions, settled <span className="text-brand-500">on-chain</span>.
      </h1>
      <p className="mx-auto mt-4 max-w-xl text-balance text-muted">
        Create a poll, cast a vote from your wallet, and watch tamper-proof
        results update in real time — every vote recorded on Soroban.
      </p>
      <div className="mt-6 flex items-center justify-center gap-6 text-sm">
        <div className="flex items-baseline gap-1.5">
          <span className="text-lg font-semibold tabular-nums">{topicCount}</span>
          <span className="text-muted">topics</span>
        </div>
        <div className="h-4 w-px bg-border" />
        <div className="flex items-baseline gap-1.5">
          <span className="text-lg font-semibold tabular-nums">{voteCount}</span>
          <span className="text-muted">votes cast</span>
        </div>
      </div>
    </section>
  );
}

function LoadError({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-surface p-10 text-center">
      <p className="font-medium text-foreground">Couldn’t reach the API</p>
      <p className="mt-1 text-sm text-muted">{message}</p>
      <p className="mt-3 text-xs text-muted">
        Make sure the backend is running on{" "}
        <code className="rounded bg-surface-2 px-1.5 py-0.5">localhost:3001</code>.
      </p>
    </div>
  );
}

export default async function Home() {
  let topics: Topic[] = [];
  let error: string | null = null;

  try {
    topics = await fetchTopics();
  } catch (e) {
    error = e instanceof Error ? e.message : "Unknown error";
  }

  const voteCount = topics.reduce((sum, t) => sum + totalVotes(t), 0);

  return (
    <div>
      <Hero topicCount={topics.length} voteCount={voteCount} />
      {error ? <LoadError message={error} /> : <TopicsExplorer topics={topics} />}
    </div>
  );
}
