"use client";

// Topic detail: title, icon badge, options as vote buttons, and live results.
//
// Phase 2a scope: full results display + wallet-gated vote buttons. The actual
// on-chain vote() transaction is wired in Phase 2b — `castVote` below is the
// single seam where that logic will land. Everything else (state, refetch,
// wallet gating, result bars) is final.

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Loader2, Check } from "lucide-react";
import { Topic, fetchTopic, totalVotes } from "@/lib/api";
import { topicIcon } from "@/lib/topicIcon";
import { useWallet } from "@/lib/wallet";
import { NETWORK } from "@/lib/network";
import { submitVote, isAlreadyVotedError, describeTxError } from "@/lib/contract";

type VoteStatus =
  | { kind: "idle" }
  | { kind: "pending"; option: number }
  | { kind: "success" }
  | { kind: "error"; message: string };

export function TopicDetail({ initialTopic }: { initialTopic: Topic }) {
  const [topic, setTopic] = useState<Topic>(initialTopic);
  const [status, setStatus] = useState<VoteStatus>({ kind: "idle" });
  // The option this user voted for in this session (locks further voting).
  const [myVote, setMyVote] = useState<number | null>(null);

  const { address, network, connect, signTransaction } = useWallet();
  const { Icon, gradient } = topicIcon(topic.title);
  const total = totalVotes(topic);
  const wrongNetwork = Boolean(address && network && network !== NETWORK);
  const canVote =
    Boolean(address) &&
    !wrongNetwork &&
    status.kind !== "pending" &&
    myVote === null;

  /** Re-read this topic from the backend and update the bars. */
  async function refetch() {
    const fresh = await fetchTopic(topic.id);
    if (fresh) setTopic(fresh);
  }

  /**
   * Cast a real on-chain vote for `optionIndex`:
   * build → simulate/prepare → Freighter sign → submit → poll → refetch.
   */
  async function castVote(optionIndex: number) {
    if (!canVote || !address) return;
    setStatus({ kind: "pending", option: optionIndex });
    try {
      await submitVote({
        topicId: topic.id,
        optionIndex,
        publicKey: address,
        signXdr: signTransaction,
      });
      // Confirmed on-chain — pull fresh tallies and lock this session's vote.
      await refetch();
      setMyVote(optionIndex);
      setStatus({ kind: "success" });
    } catch (err) {
      if (isAlreadyVotedError(err)) {
        setMyVote(optionIndex); // they already voted; lock the UI too
        setStatus({
          kind: "error",
          message: "You’ve already voted on this topic.",
        });
      } else {
        setStatus({ kind: "error", message: describeTxError(err) });
      }
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-foreground"
      >
        <ArrowLeft size={16} /> All topics
      </Link>

      {/* Header */}
      <div className="glass-panel rounded-3xl border border-black/[0.06] p-6 dark:border-white/[0.08]">
        <div className="flex items-start gap-4">
          <span
            className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br ${gradient} text-white shadow-lg shadow-black/10 ring-1 ring-white/25`}
          >
            <Icon size={26} strokeWidth={2} aria-hidden />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-medium text-muted">
              <span className="rounded-md bg-surface-2/70 px-2 py-0.5">
                #{topic.id}
              </span>
              <span>
                {total} {total === 1 ? "vote" : "votes"} · {topic.options.length}{" "}
                options
              </span>
            </div>
            <h1 className="mt-2 text-2xl font-bold leading-tight">
              {topic.title}
            </h1>
          </div>
        </div>
      </div>

      {/* Options / results */}
      <div className="mt-5 space-y-3">
        {topic.options.map((option, i) => {
          const count = topic.vote_counts[i];
          const pct = total > 0 ? Math.round((count / total) * 100) : 0;
          const isPending = status.kind === "pending" && status.option === i;
          const isMyVote = myVote === i;
          return (
            <button
              key={i}
              type="button"
              onClick={() => castVote(i)}
              disabled={!canVote}
              className={`group relative w-full overflow-hidden rounded-2xl border p-4 text-left backdrop-blur-md transition-all enabled:hover:border-brand-500/50 enabled:hover:shadow-lg enabled:hover:shadow-brand-500/10 disabled:cursor-default dark:border-white/[0.08] ${
                isMyVote
                  ? "border-brand-500/50 bg-brand-500/5"
                  : "border-black/[0.06] bg-surface/60"
              }`}
            >
              {/* Result fill bar (behind content) */}
              <div
                className="absolute inset-y-0 left-0 bg-gradient-to-r from-brand-500/20 to-brand-400/10 transition-all duration-500"
                style={{ width: `${pct}%` }}
                aria-hidden
              />
              <div className="relative z-10 flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 font-medium">
                  {isPending && <Loader2 size={15} className="animate-spin" />}
                  {isMyVote && !isPending && (
                    <Check size={15} className="text-brand-500" />
                  )}
                  {option}
                </span>
                <span className="shrink-0 text-sm tabular-nums text-muted">
                  {count} · {pct}%
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Vote status / wallet gating */}
      <div className="mt-5 text-center text-sm">
        {!address ? (
          <p className="text-muted">
            <button
              onClick={connect}
              className="font-medium text-brand-500 hover:underline"
            >
              Connect your wallet
            </button>{" "}
            to cast a vote.
          </p>
        ) : wrongNetwork ? (
          <p className="text-amber-500">
            Switch Freighter to {NETWORK} to vote on this topic.
          </p>
        ) : status.kind === "error" ? (
          <p className="text-rose-500">{status.message}</p>
        ) : status.kind === "success" ? (
          <p className="text-emerald-500">Vote recorded. Results updated below.</p>
        ) : status.kind === "pending" ? (
          <p className="text-muted">Submitting your vote…</p>
        ) : (
          <p className="text-muted">Tap an option to cast your vote.</p>
        )}
      </div>
    </div>
  );
}
