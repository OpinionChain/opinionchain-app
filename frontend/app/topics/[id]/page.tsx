import Link from "next/link";
import { fetchTopic, Topic } from "@/lib/api";
import { TopicDetail } from "@/components/TopicDetail";

// Always fresh: the backend already caches contract reads for ~30s.
export const dynamic = "force-dynamic";

function Notice({ title, body }: { title: string; body: string }) {
  return (
    <div className="mx-auto max-w-md rounded-3xl border border-dashed border-border bg-surface/60 p-10 text-center backdrop-blur">
      <p className="text-lg font-semibold">{title}</p>
      <p className="mt-1 text-sm text-muted">{body}</p>
      <Link
        href="/"
        className="mt-5 inline-block rounded-xl bg-surface-2 px-4 py-2 text-sm font-medium transition-colors hover:bg-surface-2/60"
      >
        ← Back to topics
      </Link>
    </div>
  );
}

export default async function TopicPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const numId = Number(id);

  if (!Number.isInteger(numId) || numId < 0) {
    return <Notice title="Invalid topic" body={`“${id}” is not a valid topic id.`} />;
  }

  let topic: Topic | null = null;
  let error: string | null = null;
  try {
    topic = await fetchTopic(numId);
  } catch (e) {
    error = e instanceof Error ? e.message : "Unknown error";
  }

  if (error) {
    return (
      <Notice
        title="Couldn’t reach the API"
        body="Make sure the backend is running on localhost:3001."
      />
    );
  }
  if (!topic) {
    return <Notice title="Topic not found" body={`No topic exists with id ${numId}.`} />;
  }

  return <TopicDetail initialTopic={topic} />;
}
