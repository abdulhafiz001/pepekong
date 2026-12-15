"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { PEPEKONG } from "@/lib/pepekong";
import {
  buildGoldVerifyMessage,
  detectSolanaWallets,
  extractPublicKey,
  getMobileDeepLinks,
  shortenAddress,
  uint8ToBase64,
  type DetectedWallet,
  type SolanaWalletProvider,
} from "@/lib/solana-wallet";
import { NightLeapGame } from "./NightLeapGame";

interface GoldSession {
  wallet: string;
  tier: "gold";
  method: "holdings" | "tx";
  tokenBalance: number;
  solValue: number;
  verifiedAt: number;
}

interface LivePreview {
  eligible: boolean;
  tokenBalance: number;
  solValue: number;
  usdValue: number;
  minSolRequired: number;
  solRemaining: number;
  tokensRequiredForMinSol: number | null;
  progressPct: number;
  rpcWarning?: string;
}

function formatTokens(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return "0";
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(2)}M`;
  if (amount >= 1_000) return `${(amount / 1_000).toFixed(1)}K`;
  return amount.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

export function GoldMemberSection() {
  const [wallets, setWallets] = useState<DetectedWallet[]>([]);
  const [showWalletPicker, setShowWalletPicker] = useState(false);
  const [activeProvider, setActiveProvider] =
    useState<SolanaWalletProvider | null>(null);
  const [connectedWallet, setConnectedWallet] = useState<string | null>(null);

  const [session, setSession] = useState<GoldSession | null>(null);
  const [preview, setPreview] = useState<LivePreview | null>(null);

  const [loadingSession, setLoadingSession] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [statusInfo, setStatusInfo] = useState<string | null>(null);

  const [showTxInput, setShowTxInput] = useState(false);
  const [txSignature, setTxSignature] = useState("");
  const [gameOpen, setGameOpen] = useState(false);

  const fetchSessionAndPreview = useCallback(async (walletAddr?: string) => {
    try {
      const qs = walletAddr
        ? `?wallet=${encodeURIComponent(walletAddr)}`
        : "";
      const res = await fetch(`/api/gold/session${qs}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.authenticated && data.session) {
        setSession(data.session as GoldSession);
        if (!walletAddr) {
          setConnectedWallet(data.session.wallet);
        }
      } else {
        setSession(null);
      }
      if (data.livePreview) {
        setPreview(data.livePreview as LivePreview);
      }
    } catch {
      // Keep UI responsive if network hiccups
    } finally {
      setLoadingSession(false);
    }
  }, []);

  // Detect injected wallets, restore existing Gold Pass session, and silently reconnect trusted wallet
  useEffect(() => {
    let active = true;

    const init = async () => {
      const detected = detectSolanaWallets();
      if (!active) return;
      setWallets(detected);

      let trustedWallet: string | undefined;
      for (const w of detected) {
        try {
          const res = await w.provider.connect({ onlyIfTrusted: true });
          const pk = extractPublicKey(w.provider, res);
          if (pk && active) {
            setActiveProvider(w.provider);
            setConnectedWallet(pk);
            trustedWallet = pk;
            break;
          }
        } catch {
          // Not yet trusted — ignore silently
        }
      }
      if (active) {
        await fetchSessionAndPreview(trustedWallet);
      }
    };

    void init();
    return () => {
      active = false;
    };
  }, [fetchSessionAndPreview]);

  async function handleConnectWallet(walletChoice: DetectedWallet) {
    setConnecting(true);
    setStatusError(null);
    setStatusInfo(null);

    try {
      const res = await walletChoice.provider.connect();
      const pubkey = extractPublicKey(walletChoice.provider, res);
      if (!pubkey) {
        throw new Error("Could not read public key from wallet.");
      }
      setActiveProvider(walletChoice.provider);
      setConnectedWallet(pubkey);
      setShowWalletPicker(false);
      await fetchSessionAndPreview(pubkey);
    } catch (err) {
      setStatusError(
        err instanceof Error
          ? err.message
          : "Wallet connection was cancelled. Please try again."
      );
    } finally {
      setConnecting(false);
    }
  }

  async function handleDisconnect() {
    setStatusError(null);
    setStatusInfo(null);
    try {
      await activeProvider?.disconnect?.();
    } catch {
      // ignore provider disconnect error
    }
    try {
      await fetch("/api/gold/session", { method: "DELETE" });
    } catch {
      // ignore
    }
    setActiveProvider(null);
    setConnectedWallet(null);
    setSession(null);
    setPreview(null);
    setTxSignature("");
  }

  async function handleVerifyGold() {
    if (!connectedWallet) {
      setShowWalletPicker(true);
      return;
    }

    setVerifying(true);
    setStatusError(null);
    setStatusInfo(null);

    try {
      let message: string | undefined;
      let signature: string | undefined;

      // Require a zero-gas ownership signature unless this exact wallet already has an active Gold Pass
      if (session?.wallet !== connectedWallet) {
        let provider = activeProvider;
        if (!provider) {
          const detected = detectSolanaWallets();
          provider = detected[0]?.provider ?? null;
        }
        if (!provider?.signMessage) {
          throw new Error(
            "Please reconnect your Solana wallet (Phantom or Solflare) to sign the free verification proof."
          );
        }

        message = buildGoldVerifyMessage(connectedWallet);
        const encoded = new TextEncoder().encode(message);
        const signed = await provider.signMessage(encoded, "utf8");
        const sigBytes =
          signed instanceof Uint8Array ? signed : signed.signature;
        signature = uint8ToBase64(sigBytes);
      }

      const res = await fetch("/api/gold/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          wallet: connectedWallet,
          message,
          signature,
          txSignature: txSignature.trim() || undefined,
        }),
      });

      const data = await res.json();

      if (data.unlocked && data.session) {
        setSession(data.session as GoldSession);
        setPreview({
          eligible: true,
          tokenBalance: data.tokenBalance ?? 0,
          solValue: data.solValue ?? 3,
          usdValue: data.usdValue ?? 0,
          minSolRequired: data.minSolRequired ?? PEPEKONG.gold.minSol,
          solRemaining: 0,
          tokensRequiredForMinSol: data.tokensRequiredForMinSol ?? null,
          progressPct: 100,
        });
        setStatusInfo(
          "Gold Member verified on Solana! Night Leap early access is now unlocked for your wallet."
        );
      } else {
        if (typeof data.solValue === "number") {
          setPreview({
            eligible: false,
            tokenBalance: data.tokenBalance ?? 0,
            solValue: data.solValue ?? 0,
            usdValue: data.usdValue ?? 0,
            minSolRequired: data.minSolRequired ?? PEPEKONG.gold.minSol,
            solRemaining: data.solRemaining ?? PEPEKONG.gold.minSol,
            tokensRequiredForMinSol: data.tokensRequiredForMinSol ?? null,
            progressPct: data.progressPct ?? 0,
            rpcWarning: data.rpcWarning,
          });
        }
        setStatusError(
          data.reason ||
            data.error ||
            "Could not verify 3 SOL of $PEPEKONG yet. Buy on Jupiter and verify again."
        );
      }
    } catch (err) {
      setStatusError(
        err instanceof Error
          ? err.message
          : "Verification failed. Please approve the wallet signature and try again."
      );
    } finally {
      setVerifying(false);
    }
  }

  const isGoldUnlocked = Boolean(
    session && (!connectedWallet || session.wallet === connectedWallet)
  );
  const activeWallet = connectedWallet ?? session?.wallet ?? null;
  const deepLinks = getMobileDeepLinks();

  return (
    <section
      id="gold-member"
      className="relative overflow-hidden py-16 sm:py-22 lg:py-26"
    >
      {/* Subtle Crown Gold ambient radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 h-[480px] w-[780px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-20 blur-[140px]"
        style={{
          background:
            "radial-gradient(circle, rgba(255,201,51,0.45) 0%, rgba(57,255,20,0.18) 52%, transparent 72%)",
        }}
      />

      <div className="shell relative">
        {/* Section Header */}
        <div className="mb-10 flex flex-col justify-between gap-4 sm:mb-12 md:flex-row md:items-end">
          <div>
            <span className="tabular-mono mb-2.5 inline-flex items-center gap-2 rounded-[4px] border border-[#FFC933]/40 bg-[#FFC933]/10 px-3 py-1 text-[11px] font-bold tracking-[0.2em] text-[#FFC933] uppercase">
              <svg
                className="h-3.5 w-3.5"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z" />
              </svg>
              GOLD SUBSCRIBER EARLY ACCESS · 3 SOL GATE
            </span>
            <h2 className="mt-3 text-3xl font-bold tracking-[-0.02em] text-[#EEF7F0] uppercase sm:text-4xl lg:text-[2.75rem]">
              Become a <span className="text-[#FFC933]">Gold Member</span>
            </h2>
          </div>
          <p className="max-w-md text-sm text-[#9BB3A1] sm:text-base">
            Hold or ape{" "}
            <strong className="text-[#FFC933]">
              {PEPEKONG.gold.minSol} SOL worth of {PEPEKONG.ticker}
            </strong>{" "}
            to permanently unlock early access to{" "}
            <strong className="text-[#EEF7F0]">
              Night Leap — PepeKong Rooftop Rush
            </strong>
            . Reconnect the same wallet anytime to continue playing.
          </p>
        </div>

        {/* Main 2-Column Gold Member Portal */}
        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-8">
          {/* LEFT: Game Showcase Card */}
          <div className="relative flex flex-col overflow-hidden rounded-[4px] border border-[#FFC933]/40 bg-[#0B130D] p-3 shadow-[0_20px_60px_rgba(0,0,0,0.55)]">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0 z-10 h-5 w-5 border-t-2 border-l-2 border-[#FFC933]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-0 bottom-0 z-10 h-5 w-5 border-r-2 border-b-2 border-[#39FF14]"
            />

            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[3px] border border-[#39FF14]/20">
              <Image
                src={PEPEKONG.gold.posterPath}
                alt="Night Leap — PepeKong Rooftop Rush Official Game Poster"
                fill
                sizes="(max-width: 1024px) 100vw, 46vw"
                className={`object-cover transition-all duration-500 ${
                  isGoldUnlocked ? "scale-100 brightness-100" : "brightness-85"
                }`}
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060B07] via-[#060B07]/30 to-transparent" />

              {/* Status Overlay Badge */}
              <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                <span
                  className={`tabular-mono inline-flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1 text-[11px] font-bold tracking-[0.14em] uppercase backdrop-blur-sm ${
                    isGoldUnlocked
                      ? "border-[#39FF14]/60 bg-[#060B07]/90 text-[#39FF14]"
                      : "border-[#FFC933]/55 bg-[#060B07]/90 text-[#FFC933]"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isGoldUnlocked
                        ? "bg-[#39FF14] animate-pulse"
                        : "bg-[#FFC933]"
                    }`}
                  />
                  {isGoldUnlocked ? "GAME UNLOCKED" : "LOCKED · GOLD ONLY"}
                </span>

                <span className="tabular-mono rounded-[4px] border border-[#39FF14]/30 bg-[#060B07]/85 px-2.5 py-1 text-[10px] font-bold tracking-[0.14em] text-[#EEF7F0] uppercase backdrop-blur-sm">
                  5 LEVELS · 1000 PTS
                </span>
              </div>

              {/* Bottom Title Caption */}
              <div className="absolute right-4 bottom-4 left-4">
                <p className="tabular-mono text-[11px] font-semibold tracking-[0.18em] text-[#7CFF6B] uppercase">
                  OFFICIAL PEPEKONG ARCADE GAME
                </p>
                <h3 className="text-2xl font-bold tracking-tight text-[#EEF7F0] uppercase sm:text-3xl">
                  {PEPEKONG.gold.gameTitle}{" "}
                  <span className="text-[#FFC933]">ROOFTOP RUSH</span>
                </h3>
              </div>
            </div>

            {/* Game Perks Row */}
            <div className="mt-3 grid grid-cols-3 gap-2">
              {[
                { k: "ACCESS", v: "3 SOL $PEPEKONG" },
                { k: "PROGRESS", v: "SAVED TO WALLET" },
                { k: "PLAY ON", v: "MOBILE & DESKTOP" },
              ].map((perk) => (
                <div
                  key={perk.k}
                  className="rounded-[4px] border border-[#39FF14]/15 bg-[#060B07] px-2.5 py-2 text-center"
                >
                  <span className="tabular-mono block text-[10px] tracking-[0.14em] text-[#657D6B] uppercase">
                    {perk.k}
                  </span>
                  <span className="tabular-mono mt-0.5 block text-[11px] font-bold text-[#EEF7F0]">
                    {perk.v}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* RIGHT: Interactive Gold Membership & Verification Panel */}
          <div className="flex flex-col justify-between rounded-[4px] border border-[#FFC933]/35 border-t-2 border-t-[#FFC933] bg-[#0B130D] p-5 sm:p-7">
            <div>
              {/* Panel Top Bar */}
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#39FF14]/15 pb-4">
                <div>
                  <span className="tabular-mono text-[11px] font-bold tracking-[0.18em] text-[#FFC933] uppercase">
                    GOLD MEMBER PASS
                  </span>
                  <h3 className="mt-0.5 text-xl font-bold text-[#EEF7F0] sm:text-2xl">
                    {isGoldUnlocked
                      ? "Welcome Back, Gold Member"
                      : activeWallet
                        ? "Buy & Verify 3 SOL to Unlock"
                        : "Connect Wallet to Join Gold Club"}
                  </h3>
                </div>

                {activeWallet && (
                  <div className="flex items-center gap-2">
                    <span className="tabular-mono rounded-[4px] border border-[#39FF14]/35 bg-[#060B07] px-2.5 py-1 text-xs font-bold text-[#7CFF6B]">
                      {shortenAddress(activeWallet)}
                    </span>
                    <button
                      type="button"
                      onClick={handleDisconnect}
                      className="tabular-mono cursor-pointer rounded-[4px] border border-[#39FF14]/20 px-2.5 py-1 text-[11px] font-semibold text-[#9BB3A1] uppercase transition hover:border-[#FF5A47] hover:text-[#FF5A47]"
                    >
                      Disconnect
                    </button>
                  </div>
                )}
              </div>

              {/* STATE 1: UNLOCKED GOLD MEMBER */}
              {isGoldUnlocked && activeWallet ? (
                <div className="space-y-5">
                  <div className="rounded-[4px] border border-[#39FF14]/45 bg-[#111D14] p-4">
                    <div className="flex items-center justify-between gap-3">
                      <span className="tabular-mono inline-flex items-center gap-2 text-xs font-bold tracking-[0.16em] text-[#39FF14] uppercase">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#39FF14] animate-pulse" />
                        ON-CHAIN GOLD STATUS CONFIRMED
                      </span>
                      <span className="tabular-mono text-xs font-bold text-[#FFC933]">
                        ★ TIER: GOLD
                      </span>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-[#9BB3A1]">
                      Your Solana wallet{" "}
                      <code className="tabular-mono text-[#EEF7F0]">
                        {shortenAddress(activeWallet)}
                      </code>{" "}
                      is verified for{" "}
                      <strong className="text-[#EEF7F0]">
                        Night Leap Early Access
                      </strong>
                      . Anytime you return to PepeKong and connect this wallet,
                      your game stays unlocked.
                    </p>
                    {session && (
                      <div className="mt-3 grid grid-cols-2 gap-2.5 pt-2 border-t border-[#39FF14]/15">
                        <div>
                          <span className="tabular-mono block text-[10px] tracking-[0.15em] text-[#657D6B] uppercase">
                            VERIFIED HOLDINGS
                          </span>
                          <span className="tabular-mono text-sm font-bold text-[#EEF7F0]">
                            {formatTokens(session.tokenBalance)} $PEPEKONG
                          </span>
                        </div>
                        <div>
                          <span className="tabular-mono block text-[10px] tracking-[0.15em] text-[#657D6B] uppercase">
                            SOL VALUE CONFIRMED
                          </span>
                          <span className="tabular-mono text-sm font-bold text-[#FFC933]">
                            {session.solValue.toFixed(2)} SOL
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-3 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => setGameOpen(true)}
                      className="btn-neon flex-1 cursor-pointer rounded-[4px] px-6 py-4 text-sm font-bold tracking-[0.1em] uppercase"
                    >
                      ▶ Play Night Leap Now
                    </button>
                    <Link
                      href="/play"
                      className="btn-ghost inline-flex items-center justify-center rounded-[4px] px-5 py-4 text-xs font-bold tracking-[0.1em] uppercase"
                    >
                      Open /play Arcade ↗
                    </Link>
                  </div>
                </div>
              ) : !activeWallet ? (
                /* STATE 2: NOT CONNECTED YET */
                <div className="space-y-5">
                  <ol className="space-y-3 text-sm text-[#9BB3A1]">
                    <li className="flex items-start gap-3">
                      <span className="tabular-mono mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-[#FFC933]/40 bg-[#FFC933]/10 text-xs font-bold text-[#FFC933]">
                        1
                      </span>
                      <span>
                        <strong className="text-[#EEF7F0]">
                          Connect your Solana wallet
                        </strong>{" "}
                        (Phantom, Solflare, or Backpack).
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="tabular-mono mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-[#FFC933]/40 bg-[#FFC933]/10 text-xs font-bold text-[#FFC933]">
                        2
                      </span>
                      <span>
                        <strong className="text-[#EEF7F0]">
                          Buy &amp; Verify 3 SOL of {PEPEKONG.ticker}
                        </strong>{" "}
                        directly on Solana mainnet — checked live on-chain.
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="tabular-mono mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-[#39FF14]/40 bg-[#39FF14]/10 text-xs font-bold text-[#39FF14]">
                        3
                      </span>
                      <span>
                        <strong className="text-[#EEF7F0]">
                          Instant Game Unlock
                        </strong>{" "}
                        — play Night Leap immediately and resume anytime with
                        the same wallet.
                      </span>
                    </li>
                  </ol>

                  {!showWalletPicker ? (
                    <button
                      type="button"
                      disabled={loadingSession}
                      onClick={() => {
                        setWallets(detectSolanaWallets());
                        setShowWalletPicker(true);
                      }}
                      className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-[4px] border border-[#FFC933] bg-[#FFC933] px-6 py-4 text-sm font-bold tracking-[0.1em] text-[#140E02] uppercase shadow-[0_0_28px_rgba(255,201,51,0.28)] transition hover:-translate-y-0.5 hover:bg-[#FFD866] active:translate-y-[1px] disabled:opacity-60"
                    >
                      <span>★ Become a Gold Member (3 SOL)</span>
                    </button>
                  ) : (
                    <div className="rounded-[4px] border border-[#FFC933]/35 bg-[#060B07] p-4">
                      <div className="mb-3 flex items-center justify-between">
                        <span className="tabular-mono text-xs font-bold tracking-[0.16em] text-[#FFC933] uppercase">
                          SELECT SOLANA WALLET
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowWalletPicker(false)}
                          className="tabular-mono cursor-pointer text-xs text-[#657D6B] hover:text-[#EEF7F0]"
                        >
                          Cancel
                        </button>
                      </div>

                      {wallets.length > 0 ? (
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {wallets.map((w) => (
                            <button
                              key={w.id}
                              type="button"
                              disabled={connecting}
                              onClick={() => void handleConnectWallet(w)}
                              className="btn-ghost flex cursor-pointer items-center justify-between rounded-[4px] px-4 py-3 text-sm font-bold uppercase"
                            >
                              <span>{w.name}</span>
                              <span className="tabular-mono text-[10px] text-[#39FF14]">
                                DETECTED
                              </span>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <p className="text-xs leading-relaxed text-[#9BB3A1]">
                            No Solana browser extension detected here. On
                            mobile, open PepeKong directly inside Phantom or
                            Solflare’s wallet browser:
                          </p>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <a
                              href={deepLinks.phantom}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn-neon rounded-[4px] px-4 py-2.5 text-center text-xs font-bold tracking-[0.08em] uppercase"
                            >
                              Open in Phantom ↗
                            </a>
                            <a
                              href={deepLinks.solflare}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn-ghost rounded-[4px] px-4 py-2.5 text-center text-xs font-bold tracking-[0.08em] uppercase"
                            >
                              Open in Solflare ↗
                            </a>
                          </div>
                          <p className="text-[11px] text-[#657D6B]">
                            On desktop? Install{" "}
                            <a
                              href="https://phantom.app/"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#7CFF6B] underline"
                            >
                              Phantom
                            </a>{" "}
                            or{" "}
                            <a
                              href="https://solflare.com/"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#7CFF6B] underline"
                            >
                              Solflare
                            </a>{" "}
                            and refresh.
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                /* STATE 3: CONNECTED WALLET — BUY 3 SOL & VERIFY */
                <div className="space-y-5">
                  {/* Live Progress Meter */}
                  <div className="rounded-[4px] border border-[#39FF14]/22 bg-[#060B07] p-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="tabular-mono text-[11px] font-semibold tracking-[0.16em] text-[#9BB3A1] uppercase">
                        YOUR $PEPEKONG BALANCE
                      </span>
                      <span className="tabular-mono text-sm font-bold text-[#FFC933]">
                        {(preview?.solValue ?? 0).toFixed(2)} /{" "}
                        {PEPEKONG.gold.minSol}.00 SOL
                      </span>
                    </div>

                    <div className="mt-2.5 h-3 w-full overflow-hidden rounded-[2px] border border-[#FFC933]/30 bg-[#0B130D] p-0.5">
                      <div
                        className="h-full rounded-[1px] transition-all duration-500"
                        style={{
                          width: `${Math.max(4, preview?.progressPct ?? 0)}%`,
                          background:
                            "linear-gradient(90deg, #39FF14 0%, #FFC933 100%)",
                        }}
                      />
                    </div>

                    <div className="tabular-mono mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#9BB3A1]">
                      <span>
                        Holding:{" "}
                        <strong className="text-[#EEF7F0]">
                          {formatTokens(preview?.tokenBalance ?? 0)} $PEPEKONG
                        </strong>
                      </span>
                      {preview?.tokensRequiredForMinSol ? (
                        <span>
                          3 SOL ≈{" "}
                          <strong className="text-[#7CFF6B]">
                            {formatTokens(preview.tokensRequiredForMinSol)}{" "}
                            $PEPEKONG
                          </strong>
                        </span>
                      ) : null}
                    </div>
                  </div>

                  {/* Buy & Verify CTA Buttons */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <a
                      href={PEPEKONG.links.jupiter}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-neon inline-flex items-center justify-center gap-2 rounded-[4px] px-5 py-3.5 text-xs font-bold tracking-[0.08em] uppercase sm:text-sm"
                    >
                      1. Buy 3 SOL on Jupiter ↗
                    </a>

                    <button
                      type="button"
                      disabled={verifying}
                      onClick={() => void handleVerifyGold()}
                      className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-[4px] border border-[#FFC933] bg-[#FFC933] px-5 py-3.5 text-xs font-bold tracking-[0.08em] text-[#140E02] uppercase transition hover:-translate-y-0.5 hover:bg-[#FFD866] active:translate-y-[1px] disabled:opacity-60 sm:text-sm"
                    >
                      {verifying
                        ? "Checking Blockchain..."
                        : "2. Verify & Unlock Game"}
                    </button>
                  </div>

                  {/* Optional TX Signature fallback for instant post-swap proof */}
                  <div className="border-t border-[#39FF14]/12 pt-3">
                    <button
                      type="button"
                      onClick={() => setShowTxInput((v) => !v)}
                      className="tabular-mono cursor-pointer text-[11px] font-semibold tracking-[0.12em] text-[#9BB3A1] underline decoration-[#39FF14]/40 underline-offset-4 hover:text-[#7CFF6B]"
                    >
                      {showTxInput
                        ? "Hide transaction signature input"
                        : "Just swapped 3 SOL? Optional: paste Solana TX signature"}
                    </button>

                    {showTxInput && (
                      <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
                        <input
                          type="text"
                          value={txSignature}
                          onChange={(e) => setTxSignature(e.target.value)}
                          placeholder="Paste Solana swap TX signature from Solscan / Phantom"
                          className="tabular-mono flex-1 rounded-[4px] border border-[#39FF14]/25 bg-[#060B07] px-3 py-2 text-xs text-[#EEF7F0] placeholder:text-[#657D6B] focus:border-[#FFC933] focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={verifying || txSignature.trim().length < 32}
                          onClick={() => void handleVerifyGold()}
                          className="btn-ghost tabular-mono cursor-pointer rounded-[4px] px-4 py-2 text-xs font-bold uppercase disabled:opacity-45"
                        >
                          Verify TX
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Feedback Banners */}
              {statusInfo && (
                <div className="mt-4 rounded-[4px] border border-[#39FF14]/45 bg-[#39FF14]/10 px-4 py-3 text-xs font-semibold text-[#7CFF6B]">
                  {statusInfo}
                </div>
              )}
              {statusError && (
                <div className="mt-4 rounded-[4px] border border-[#FF5A47]/45 bg-[#FF5A47]/10 px-4 py-3 text-xs leading-relaxed text-[#FFB4AB]">
                  {statusError}
                </div>
              )}
            </div>

            {/* Bottom Security Trust Note */}
            <p className="tabular-mono mt-6 border-t border-[#39FF14]/12 pt-4 text-[11px] leading-relaxed text-[#657D6B]">
              READ-ONLY WALLET VERIFICATION · ZERO GAS SIGNATURE · VERIFIED
              DIRECTLY AGAINST SOLANA MAINNET CA{" "}
              <span className="text-[#9BB3A1]">{PEPEKONG.shortCa}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Full-Screen Gated Game Overlay */}
      {gameOpen && isGoldUnlocked && activeWallet && (
        <NightLeapGame
          wallet={activeWallet}
          onClose={() => setGameOpen(false)}
        />
      )}
    </section>
  );
}
