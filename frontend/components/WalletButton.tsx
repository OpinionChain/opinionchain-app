"use client";

import { useEffect, useRef, useState } from "react";
import { Wallet, Check, LogOut, Copy, AlertTriangle } from "lucide-react";
import { useWallet, truncateAddress } from "@/lib/wallet";
import { NETWORK } from "@/lib/network";

/**
 * Header wallet control. Three states:
 *  - disconnected: a "Connect Wallet" button that triggers the Freighter flow
 *  - connecting:   a disabled "Connecting…" state
 *  - connected:    the truncated address with a dropdown (copy / disconnect)
 * Also surfaces a small warning if Freighter is on the wrong network.
 */
export function WalletButton() {
  const { address, connecting, error, network, connect, disconnect } = useWallet();
  const [menuOpen, setMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close the dropdown when clicking outside it.
  useEffect(() => {
    if (!menuOpen) return;
    function onClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [menuOpen]);

  const wrongNetwork = address && network && network !== NETWORK;

  async function copyAddress() {
    if (!address) return;
    await navigator.clipboard.writeText(address);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  // Disconnected
  if (!address) {
    return (
      <div className="flex flex-col items-end">
        <button
          type="button"
          onClick={connect}
          disabled={connecting}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-brand-500 to-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-brand-500/25 transition-all hover:shadow-brand-500/40 disabled:opacity-70"
        >
          <Wallet size={16} strokeWidth={2.2} />
          {connecting ? "Connecting…" : "Connect Wallet"}
        </button>
        {error && (
          <span className="mt-1 max-w-[15rem] text-right text-xs text-rose-500">
            {error}
          </span>
        )}
      </div>
    );
  }

  // Connected
  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setMenuOpen((o) => !o)}
        className="inline-flex items-center gap-2 rounded-xl border border-black/[0.08] bg-surface/70 px-3.5 py-2 text-sm font-medium backdrop-blur-md transition-colors hover:bg-surface-2/70 dark:border-white/[0.1]"
      >
        <span
          className={`h-2 w-2 rounded-full ${wrongNetwork ? "bg-amber-400" : "bg-emerald-400"}`}
        />
        <span className="font-mono">{truncateAddress(address)}</span>
      </button>

      {menuOpen && (
        <div className="glass-panel absolute right-0 mt-2 w-56 rounded-2xl border border-black/[0.08] p-2 shadow-xl dark:border-white/[0.1]">
          {wrongNetwork && (
            <div className="mb-1 flex items-start gap-2 rounded-xl bg-amber-400/10 px-3 py-2 text-xs text-amber-600 dark:text-amber-400">
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              <span>
                Freighter is on <b>{network}</b>. Switch to <b>{NETWORK}</b> to
                vote.
              </span>
            </div>
          )}
          <div className="px-3 py-2">
            <p className="text-xs text-muted">Connected</p>
            <p className="break-all font-mono text-xs text-foreground">
              {address}
            </p>
          </div>
          <button
            type="button"
            onClick={copyAddress}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm transition-colors hover:bg-surface-2/70"
          >
            {copied ? (
              <Check size={15} className="text-emerald-500" />
            ) : (
              <Copy size={15} />
            )}
            {copied ? "Copied" : "Copy address"}
          </button>
          <button
            type="button"
            onClick={() => {
              disconnect();
              setMenuOpen(false);
            }}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-rose-500 transition-colors hover:bg-rose-500/10"
          >
            <LogOut size={15} />
            Disconnect
          </button>
        </div>
      )}
    </div>
  );
}
