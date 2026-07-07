import type { Metadata } from "next";
import "./globals.css";
import { Header } from "@/components/Header";
import { WalletProvider } from "@/lib/wallet";

export const metadata: Metadata = {
  title: "OpinionChain — on-chain opinion polling",
  description:
    "Create polls and vote on-chain. Tamper-proof opinions, powered by Soroban on Stellar.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        {/* Decorative, low-opacity blurred orbs for depth. Purely cosmetic. */}
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        >
          <div className="absolute -left-32 -top-40 h-[28rem] w-[28rem] rounded-full bg-brand-500/20 blur-[120px]" />
          <div className="absolute right-[-10rem] top-24 h-[26rem] w-[26rem] rounded-full bg-accent/15 blur-[120px]" />
          <div className="absolute bottom-[-12rem] left-1/3 h-[24rem] w-[24rem] rounded-full bg-brand-700/15 blur-[120px]" />
        </div>

        <WalletProvider>
          <Header />
          <main className="mx-auto max-w-5xl px-5 py-10">{children}</main>
        </WalletProvider>
      </body>
    </html>
  );
}
