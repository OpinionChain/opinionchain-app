"use client";

// Freighter wallet integration via React context.
//
// Exposes connection state + connect/disconnect to the whole app. All calls to
// @stellar/freighter-api happen in the browser only (inside effects/handlers),
// and its methods live on the default export in this build, so we import it as
// `freighter` and call `freighter.requestAccess()` etc.

import freighter from "@stellar/freighter-api";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { NETWORK, NETWORK_PASSPHRASE } from "./network";

interface WalletState {
  address: string | null;
  connecting: boolean;
  error: string | null;
  /** Freighter detected in the browser? null = not yet checked. */
  installed: boolean | null;
  /** The network Freighter is currently set to (e.g. "TESTNET"). */
  network: string | null;
  connect: () => Promise<void>;
  disconnect: () => void;
  /** Sign a base64 tx XDR with Freighter; resolves to the signed XDR. */
  signTransaction: (xdr: string) => Promise<string>;
}

const WalletContext = createContext<WalletState | null>(null);

// Remember that the user connected before, so we can silently restore the
// address on reload (without re-prompting) if they're still allowed.
const STORAGE_KEY = "opinionchain:connected";

/** Normalize freighter's isConnected(), which returns an object in v6. */
async function detectInstalled(): Promise<boolean> {
  try {
    const res = await freighter.isConnected();
    if (typeof res === "boolean") return res;
    return Boolean(res?.isConnected);
  } catch {
    return false;
  }
}

/** Turn Freighter's various error shapes into a friendly message. */
function friendlyError(raw: unknown): string {
  const msg =
    typeof raw === "string"
      ? raw
      : raw instanceof Error
        ? raw.message
        : String(raw ?? "");
  if (/not.*(installed|detected|found)/i.test(msg)) {
    return "Freighter wallet not detected. Install the extension to continue.";
  }
  if (/reject|denied|declined/i.test(msg)) {
    return "Connection request was declined.";
  }
  return msg || "Could not connect to Freighter.";
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const [address, setAddress] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [installed, setInstalled] = useState<boolean | null>(null);
  const [network, setNetwork] = useState<string | null>(null);

  // On mount: detect Freighter and, if the user connected before and is still
  // allowed, restore their address without prompting.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const isInstalled = await detectInstalled();
      if (cancelled) return;
      setInstalled(isInstalled);
      if (!isInstalled) return;

      const wasConnected = localStorage.getItem(STORAGE_KEY) === "1";
      if (!wasConnected) return;

      try {
        const allowed = await freighter.isAllowed();
        const isAllowed =
          typeof allowed === "boolean" ? allowed : Boolean(allowed?.isAllowed);
        if (!isAllowed) return;

        const res = await freighter.getAddress();
        if (!cancelled && res?.address) {
          setAddress(res.address);
          void refreshNetwork();
        }
      } catch {
        // Silent — user can connect manually.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const refreshNetwork = useCallback(async () => {
    try {
      const res = await freighter.getNetwork();
      const net = typeof res === "string" ? res : res?.network;
      if (net) setNetwork(net);
    } catch {
      /* ignore */
    }
  }, []);

  const connect = useCallback(async () => {
    setConnecting(true);
    setError(null);
    try {
      const isInstalled = await detectInstalled();
      setInstalled(isInstalled);
      if (!isInstalled) {
        throw new Error("Freighter wallet not detected.");
      }

      // requestAccess prompts the user and returns { address, error }.
      const res = await freighter.requestAccess();
      if (res?.error) throw new Error(res.error);
      if (!res?.address) throw new Error("No address returned from Freighter.");

      setAddress(res.address);
      localStorage.setItem(STORAGE_KEY, "1");
      await refreshNetwork();
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setConnecting(false);
    }
  }, [refreshNetwork]);

  const disconnect = useCallback(() => {
    setAddress(null);
    setNetwork(null);
    setError(null);
    localStorage.removeItem(STORAGE_KEY);
    // Note: Freighter has no programmatic "revoke"; this clears our app state.
  }, []);

  // Sign a transaction XDR with Freighter using the connected account. Throws a
  // clean Error on decline/failure so callers can classify it.
  const signTransaction = useCallback(
    async (xdr: string): Promise<string> => {
      if (!address) throw new Error("Wallet not connected.");
      const res = await freighter.signTransaction(xdr, {
        networkPassphrase: NETWORK_PASSPHRASE,
        address,
      });
      if (res?.error) {
        const msg =
          typeof res.error === "string" ? res.error : "Freighter signing failed.";
        throw new Error(msg);
      }
      if (!res?.signedTxXdr) throw new Error("No signed transaction returned.");
      return res.signedTxXdr;
    },
    [address]
  );

  return (
    <WalletContext.Provider
      value={{
        address,
        connecting,
        error,
        installed,
        network,
        connect,
        disconnect,
        signTransaction,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet(): WalletState {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be used within <WalletProvider>");
  return ctx;
}

/** Shorten a Stellar address for display: GABC…WXYZ */
export function truncateAddress(address: string): string {
  if (address.length <= 10) return address;
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}
