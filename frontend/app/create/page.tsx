"use client";

// Create-topic page. Wallet-gated like the vote flow. Builds a create_topic
// call via lib/contract.ts (prepare → Freighter sign → submit → poll) and
// surfaces the new topic id on success.

import { useState } from "react";
import Link from "next/link";
import { Plus, X, Loader2, Sparkles, ArrowRight } from "lucide-react";
import { useWallet } from "@/lib/wallet";
import { NETWORK } from "@/lib/network";
import { submitCreateTopic, describeTxError } from "@/lib/contract";

const MIN_OPTIONS = 2;
const MAX_OPTIONS = 6;

type Status =
  | { kind: "idle" }
  | { kind: "pending" }
  | { kind: "success"; id: number }
  | { kind: "error"; message: string };

/** Validate the form; returns an error string or null if valid. */
function validate(title: string, options: string[]): string | null {
  if (!title.trim()) return "Give your topic a title.";
  const trimmed = options.map((o) => o.trim());
  if (trimmed.some((o) => !o)) return "Every option needs text (or remove it).";
  if (trimmed.length < MIN_OPTIONS) return "Add at least two options.";
  const lower = trimmed.map((o) => o.toLowerCase());
  if (new Set(lower).size !== lower.length) return "Options must be unique.";
  return null;
}

export default function CreatePage() {
  const { address, network, connect, signTransaction } = useWallet();

  const [title, setTitle] = useState("");
  const [options, setOptions] = useState<string[]>(["", ""]);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const wrongNetwork = Boolean(address && network && network !== NETWORK);
  const submitting = status.kind === "pending";

  function setOption(i: number, value: string) {
    setOptions((prev) => prev.map((o, idx) => (idx === i ? value : o)));
  }
  function addOption() {
    setOptions((prev) => (prev.length < MAX_OPTIONS ? [...prev, ""] : prev));
  }
  function removeOption(i: number) {
    setOptions((prev) =>
      prev.length > MIN_OPTIONS ? prev.filter((_, idx) => idx !== i) : prev
    );
  }
  function resetForm() {
    setTitle("");
    setOptions(["", ""]);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!address || wrongNetwork) return;

    const error = validate(title, options);
    if (error) {
      setStatus({ kind: "error", message: error });
      return;
    }

    setStatus({ kind: "pending" });
    try {
      const id = await submitCreateTopic({
        title: title.trim(),
        options: options.map((o) => o.trim()),
        publicKey: address,
        signXdr: signTransaction,
      });
      setStatus({ kind: "success", id });
      resetForm();
    } catch (err) {
      setStatus({ kind: "error", message: describeTxError(err) });
    }
  }

  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Create a topic</h1>
        <p className="mt-2 text-muted">
          Pose a question, add the options, and let the chain keep score.
        </p>
      </div>

      {/* Success state */}
      {status.kind === "success" ? (
        <div className="glass-panel rounded-3xl border border-black/[0.06] p-8 text-center dark:border-white/[0.08]">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-lg shadow-brand-500/25">
            <Sparkles size={26} />
          </span>
          <h2 className="mt-4 text-xl font-semibold">Topic #{status.id} created</h2>
          <p className="mt-1 text-sm text-muted">
            It’s live on-chain and ready for votes.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Link
              href={`/topics/${status.id}`}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-brand-500/25 transition-shadow hover:shadow-brand-500/40"
            >
              View topic <ArrowRight size={16} />
            </Link>
            <button
              type="button"
              onClick={() => setStatus({ kind: "idle" })}
              className="rounded-2xl border border-black/[0.08] bg-surface/70 px-5 py-2.5 text-sm font-medium transition-colors hover:bg-surface-2/70 dark:border-white/[0.1]"
            >
              Create another
            </button>
          </div>
        </div>
      ) : !address ? (
        /* Wallet-gated state */
        <div className="glass-panel rounded-3xl border border-dashed border-black/[0.1] p-10 text-center dark:border-white/[0.12]">
          <p className="text-lg font-semibold">Connect your wallet to create a topic</p>
          <p className="mt-1 text-sm text-muted">
            Creating a topic writes to the blockchain and needs a signature.
          </p>
          <button
            type="button"
            onClick={connect}
            className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-brand-500/25 transition-shadow hover:shadow-brand-500/40"
          >
            Connect Wallet
          </button>
        </div>
      ) : (
        /* The form */
        <form
          onSubmit={onSubmit}
          className="glass-panel space-y-6 rounded-3xl border border-black/[0.06] p-6 dark:border-white/[0.08]"
        >
          {wrongNetwork && (
            <div className="rounded-2xl bg-amber-400/10 px-4 py-3 text-sm text-amber-600 dark:text-amber-400">
              Freighter is on <b>{network}</b>. Switch to <b>{NETWORK}</b> to
              create a topic.
            </div>
          )}

          {/* Title */}
          <div>
            <label className="mb-2 block text-sm font-medium">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Best chain for on-chain polling?"
              maxLength={200}
              className="w-full rounded-2xl border border-black/[0.08] bg-surface/60 px-4 py-3 text-sm outline-none backdrop-blur-md transition-all placeholder:text-muted focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-white/[0.1]"
            />
          </div>

          {/* Options */}
          <div>
            <label className="mb-2 block text-sm font-medium">
              Options{" "}
              <span className="font-normal text-muted">
                ({options.length}/{MAX_OPTIONS})
              </span>
            </label>
            <div className="space-y-2.5">
              {options.map((option, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-surface-2/70 text-xs font-semibold text-muted">
                    {i + 1}
                  </span>
                  <input
                    type="text"
                    value={option}
                    onChange={(e) => setOption(i, e.target.value)}
                    placeholder={`Option ${i + 1}`}
                    maxLength={100}
                    className="w-full rounded-2xl border border-black/[0.08] bg-surface/60 px-4 py-2.5 text-sm outline-none backdrop-blur-md transition-all placeholder:text-muted focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-white/[0.1]"
                  />
                  <button
                    type="button"
                    onClick={() => removeOption(i)}
                    disabled={options.length <= MIN_OPTIONS}
                    aria-label={`Remove option ${i + 1}`}
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-muted transition-colors enabled:hover:bg-rose-500/10 enabled:hover:text-rose-500 disabled:opacity-30"
                  >
                    <X size={16} />
                  </button>
                </div>
              ))}
            </div>
            {options.length < MAX_OPTIONS && (
              <button
                type="button"
                onClick={addOption}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-black/[0.08] bg-surface/60 px-3.5 py-2 text-sm font-medium text-muted transition-colors hover:text-foreground dark:border-white/[0.1]"
              >
                <Plus size={15} /> Add option
              </button>
            )}
          </div>

          {/* Error */}
          {status.kind === "error" && (
            <p className="text-sm text-rose-500">{status.message}</p>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={submitting || wrongNetwork}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-500/25 transition-all hover:shadow-brand-500/40 disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 size={16} className="animate-spin" /> Submitting to chain…
              </>
            ) : (
              "Create topic"
            )}
          </button>
          {submitting && (
            <p className="text-center text-xs text-muted">
              Approve the transaction in Freighter, then wait for confirmation.
            </p>
          )}
        </form>
      )}
    </div>
  );
}
