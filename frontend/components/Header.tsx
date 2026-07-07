import Link from "next/link";
import { WalletButton } from "./WalletButton";

/**
 * The OpinionChain logo mark: a small gradient tile with a linked-nodes glyph,
 * evoking "opinions on a chain".
 */
function LogoMark() {
  return (
    <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 shadow-sm">
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="white"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="6" cy="6" r="2.5" />
        <circle cx="18" cy="9" r="2.5" />
        <circle cx="9" cy="18" r="2.5" />
        <path d="M8 7l8 1M8.5 16l0.5-7" />
      </svg>
    </span>
  );
}

/** Sticky top navigation, present on every page via the root layout. */
export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-black/[0.06] bg-surface/60 backdrop-blur-xl backdrop-saturate-150 dark:border-white/[0.08]">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5">
        <Link href="/" className="flex items-center gap-2.5">
          <LogoMark />
          <span className="text-[15px] font-semibold tracking-tight">
            Opinion<span className="text-brand-500">Chain</span>
          </span>
        </Link>

        <nav className="flex items-center gap-1 text-sm">
          <Link
            href="/"
            className="rounded-lg px-3 py-2 font-medium text-muted transition-colors hover:bg-surface-2/70 hover:text-foreground"
          >
            Explore
          </Link>
          <Link
            href="/create"
            className="rounded-lg px-3 py-2 font-medium text-muted transition-colors hover:bg-surface-2/70 hover:text-foreground"
          >
            Create
          </Link>
          <div className="ml-2">
            <WalletButton />
          </div>
        </nav>
      </div>
    </header>
  );
}
