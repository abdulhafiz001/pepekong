"use client";

import { PublicKey, SystemProgram, Transaction } from "@solana/web3.js";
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
  txSignature: string;
  solPaid: number;
  verifiedAt: number;
}

export function GoldMemberSection() {
  const [wallets, setWallets] = useState<DetectedWallet[]>([]);
  const [showWalletPicker, setShowWalletPicker] = useState(false);
  const [activeProvider, setActiveProvider] =
    useState<SolanaWalletProvider | null>(null);
  const [connectedWallet, setConnectedWallet] = useState<string | null>(null);

  const [session, setSession] = useState<GoldSession | null>(null);
  const [walletSolBalance, setWalletSolBalance] = useState<number | null>(null);
  const [priceSol, setPriceSol] = useState<number>(PEPEKONG.gold.minSol);
  const [treasuryWallet, setTreasuryWallet] = useState<string>(
    PEPEKONG.gold.treasuryWallet
  );

  const [loadingSession, setLoadingSession] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [paying, setPaying] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [pendingTx, setPendingTx] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [statusInfo, setStatusInfo] = useState<string | null>(null);

  const [showTxInput, setShowTxInput] = useState(false);
  const [txSignatureInput, setTxSignatureInput] = useState("");
  const [gameOpen, setGameOpen] = useState(false);

  const fetchSessionAndBalance = useCallback(async (walletAddr?: string) => {
    try {
      const qs = walletAddr
        ? `?wallet=${encodeURIComponent(walletAddr)}`
        : "";
      const res = await fetch(`/api/gold/session${qs}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();

      if (data.config?.treasuryWallet) {
        setTreasuryWallet(data.config.treasuryWallet);
      }
      if (typeof data.config?.priceSol === "number") {
        setPriceSol(data.config.priceSol);
      }
      if (typeof data.walletSolBalance === "number") {
        setWalletSolBalance(data.walletSolBalance);
      } else if (walletAddr) {
        setWalletSolBalance(null);
      }

      if (data.authenticated && data.session) {
        setSession(data.session as GoldSession);
        if (!walletAddr) {
          setConnectedWallet(data.session.wallet);
        }
      } else {
        setSession(null);
      }
    } catch {
      // Keep UI responsive on transient network error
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
        await fetchSessionAndBalance(trustedWallet);
      }
    };

    void init();
    return () => {
      active = false;
    };
  }, [fetchSessionAndBalance]);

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
      await fetchSessionAndBalance(pubkey);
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
    setPendingTx(null);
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
    setWalletSolBalance(null);
    setTxSignatureInput("");
  }

  function resolveProvider(): SolanaWalletProvider | null {
    if (activeProvider) return activeProvider;
    const detected = detectSolanaWallets();
    return detected[0]?.provider ?? null;
  }

  async function handlePaySolAndUnlock() {
    if (!connectedWallet) {
      setShowWalletPicker(true);
      return;
    }

    const provider = resolveProvider();
    if (!provider) {
      setStatusError(
        "Wallet provider not found. Please reconnect Phantom or Solflare."
      );
      return;
    }

    setPaying(true);
    setStatusError(null);
    setStatusInfo("Preparing 3 SOL transfer on Solana mainnet...");
    setPendingTx(null);

    try {
      // 1. Fetch fresh blockhash, treasury wallet, and live SOL balance from server
      const prepRes = await fetch(
        `/api/gold/prepare?wallet=${encodeURIComponent(connectedWallet)}`,
        { cache: "no-store" }
      );
      const prep = await prepRes.json();
      if (!prepRes.ok || !prep.blockhash || !prep.treasuryWallet) {
        throw new Error(
          prep.error || "Could not prepare Solana transaction. Please retry."
        );
      }

      if (typeof prep.walletSolBalance === "number") {
        setWalletSolBalance(prep.walletSolBalance);
        if (prep.walletSolBalance < prep.priceSol + 0.0005) {
          throw new Error(
            `Insufficient SOL balance. You currently have ${prep.walletSolBalance.toFixed(
              4
            )} SOL, and need at least ${(prep.priceSol + 0.001).toFixed(
              3
            )} SOL (${prep.priceSol} SOL + network fee).`
          );
        }
      }

      // 2. Construct exact SystemProgram.transfer to developer's Solana wallet
      const fromPubkey = new PublicKey(connectedWallet);
      const toPubkey = new PublicKey(prep.treasuryWallet);
      const tx = new Transaction({
        recentBlockhash: prep.blockhash,
        feePayer: fromPubkey,
      }).add(
        SystemProgram.transfer({
          fromPubkey,
          toPubkey,
          lamports: prep.lamports,
        })
      );

      setStatusInfo(
        `Approve the ${prep.priceSol} SOL transfer to ${shortenAddress(
          prep.treasuryWallet
        )} in your wallet...`
      );

      // 3. Sign & send via wallet (supports both signAndSendTransaction and signTransaction fallback)
      let txSig = "";
      if (typeof provider.signAndSendTransaction === "function") {
        const sendRes = await provider.signAndSendTransaction(tx, {
          preflightCommitment: "confirmed",
        });
        txSig = typeof sendRes === "string" ? sendRes : sendRes.signature;
      } else if (typeof provider.signTransaction === "function") {
        const signedTx = await provider.signTransaction(tx);
        const rawBytes = await signedTx.serialize();
        const relayRes = await fetch("/api/gold/prepare", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            signedTransactionBase64: uint8ToBase64(rawBytes),
          }),
        });
        const relayData = await relayRes.json();
        if (!relayRes.ok || !relayData.signature) {
          throw new Error(
            relayData.error || "Could not broadcast signed transaction."
          );
        }
        txSig = relayData.signature;
      } else {
        throw new Error(
          "Your wallet does not support signing Solana transfers. Please use Phantom or Solflare."
        );
      }

      if (!txSig) {
        throw new Error("Transaction signature was not returned by wallet.");
      }

      setPendingTx(txSig);
      setStatusInfo(
        "Transaction sent! Confirming 3 SOL payment on Solana blockchain..."
      );

      // 4. Verify confirmed payment on-chain and mint Gold Member Pass cookie
      const verifyRes = await fetch("/api/gold/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          wallet: connectedWallet,
          mode: "payment",
          txSignature: txSig,
        }),
      });
      const verifyData = await verifyRes.json();

      if (verifyData.unlocked && verifyData.session) {
        setSession(verifyData.session as GoldSession);
        setStatusInfo(
          "3 SOL confirmed on Solana! Gold Member Pass unlocked — Night Leap is ready to play."
        );
        void fetchSessionAndBalance(connectedWallet);
      } else {
        // Save TX into the manual restore box in case confirmation took slightly longer
        setTxSignatureInput(txSig);
        setShowTxInput(true);
        setStatusError(
          verifyData.reason ||
            verifyData.error ||
            "Your transaction was sent, still awaiting Solana finality. Click 'Verify TX' below in a few seconds."
        );
      }
    } catch (err) {
      setStatusInfo(null);
      setStatusError(
        err instanceof Error
          ? err.message
          : "Payment was cancelled or could not be completed."
      );
    } finally {
      setPaying(false);
    }
  }

  async function handleRestoreAccess(explicitTx?: string) {
    if (!connectedWallet) {
      setShowWalletPicker(true);
      return;
    }

    setRestoring(true);
    setStatusError(null);
    setStatusInfo(null);

    try {
      let message: string | undefined;
      let signature: string | undefined;

      if (session?.wallet !== connectedWallet) {
        const provider = resolveProvider();
        if (!provider?.signMessage) {
          throw new Error(
            "Please reconnect Phantom or Solflare to sign the free wallet ownership check."
          );
        }

        setStatusInfo("Approve the free zero-gas signature in your wallet...");
        message = buildGoldVerifyMessage(connectedWallet);
        const encoded = new TextEncoder().encode(message);
        const signed = await provider.signMessage(encoded, "utf8");
        const sigBytes =
          signed instanceof Uint8Array ? signed : signed.signature;
        signature = uint8ToBase64(sigBytes);
      }

      setStatusInfo(
        "Checking Solana mainnet for your confirmed 3 SOL Gold payment..."
      );

      const res = await fetch("/api/gold/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          wallet: connectedWallet,
          mode: "restore",
          message,
          signature,
          txSignature: (explicitTx ?? txSignatureInput).trim() || undefined,
        }),
      });
      const data = await res.json();

      if (data.unlocked && data.session) {
        setSession(data.session as GoldSession);
        setStatusInfo(
          "Gold Member payment verified on Solana! Night Leap is unlocked for your wallet."
        );
      } else {
        setStatusInfo(null);
        setStatusError(
          data.reason ||
            data.error ||
            "No confirmed 3 SOL payment was found for this wallet yet."
        );
      }
    } catch (err) {
      setStatusInfo(null);
      setStatusError(
        err instanceof Error
          ? err.message
          : "Could not verify wallet ownership. Please try again."
      );
    } finally {
      setRestoring(false);
    }
  }

  const isGoldUnlocked = Boolean(
    session && (!connectedWallet || session.wallet === connectedWallet)
  );
  const activeWallet = connectedWallet ?? session?.wallet ?? null;
  const deepLinks = getMobileDeepLinks();
  const hasEnoughSol =
    walletSolBalance === null || walletSolBalance >= priceSol + 0.0005;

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
              GOLD SUBSCRIBER EARLY ACCESS · {priceSol} SOL PASS
            </span>
            <h2 className="mt-3 text-3xl font-bold tracking-[-0.02em] text-[#EEF7F0] uppercase sm:text-4xl lg:text-[2.75rem]">
              Become a <span className="text-[#FFC933]">Gold Member</span>
            </h2>
          </div>
          <p className="max-w-md text-sm text-[#9BB3A1] sm:text-base">
            Unlock permanent early access to{" "}
            <strong className="text-[#EEF7F0]">
              Night Leap — PepeKong Rooftop Rush
            </strong>{" "}
            with a one-time{" "}
            <strong className="text-[#FFC933]">{priceSol} SOL</strong> Gold Pass
            payment on Solana. Come back anytime and reconnect the same wallet
            to keep playing.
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
              <div className="absolute top-3 right-3 left-3 flex items-center justify-between gap-2">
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
                { k: "GOLD PASS", v: `${priceSol} SOL ONE-TIME` },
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

          {/* RIGHT: Interactive Gold Membership Payment & Verification Panel */}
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
                        ? `Pay ${priceSol} SOL to Unlock Night Leap`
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
                        ON-CHAIN GOLD PASS CONFIRMED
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
                      . Anytime you return and connect this same wallet, your
                      game stays unlocked automatically.
                    </p>
                    {session && (
                      <div className="mt-3 grid grid-cols-2 gap-2.5 border-t border-[#39FF14]/15 pt-2.5">
                        <div>
                          <span className="tabular-mono block text-[10px] tracking-[0.15em] text-[#657D6B] uppercase">
                            CONFIRMED PAYMENT
                          </span>
                          <span className="tabular-mono text-sm font-bold text-[#FFC933]">
                            {session.solPaid.toFixed(2)} SOL
                          </span>
                        </div>
                        <div>
                          <span className="tabular-mono block text-[10px] tracking-[0.15em] text-[#657D6B] uppercase">
                            ON-CHAIN RECEIPT
                          </span>
                          <a
                            href={`https://solscan.io/tx/${session.txSignature}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="tabular-mono text-xs font-bold text-[#7CFF6B] underline decoration-[#39FF14]/40 underline-offset-2 hover:text-[#39FF14]"
                          >
                            {shortenAddress(session.txSignature)} ↗
                          </a>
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
                          Approve a one-time {priceSol} SOL payment
                        </strong>{" "}
                        directly to the official PepeKong Gold treasury wallet
                        on Solana.
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="tabular-mono mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-[#39FF14]/40 bg-[#39FF14]/10 text-xs font-bold text-[#39FF14]">
                        3
                      </span>
                      <span>
                        <strong className="text-[#EEF7F0]">
                          Instant &amp; Permanent Unlock
                        </strong>{" "}
                        — as soon as Solana confirms, Night Leap unlocks and
                        stays tied to your wallet forever.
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
                      <span>★ Become a Gold Member ({priceSol} SOL)</span>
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
                /* STATE 3: CONNECTED WALLET — PAY 3 SOL DIRECTLY OR RESTORE ACCESS */
                <div className="space-y-5">
                  {/* Payment Summary Box */}
                  <div className="rounded-[4px] border border-[#FFC933]/25 bg-[#060B07] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#39FF14]/12 pb-3">
                      <span className="tabular-mono text-[11px] font-semibold tracking-[0.16em] text-[#9BB3A1] uppercase">
                        GOLD PASS PRICE
                      </span>
                      <span className="tabular-mono text-lg font-bold text-[#FFC933]">
                        {priceSol} SOL
                      </span>
                    </div>

                    <div className="mt-3 space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="tabular-mono text-[#657D6B] uppercase">
                          YOUR SOL BALANCE
                        </span>
                        <span
                          className={`tabular-mono font-bold ${
                            hasEnoughSol ? "text-[#7CFF6B]" : "text-[#FF5A47]"
                          }`}
                        >
                          {walletSolBalance !== null
                            ? `${walletSolBalance.toFixed(4)} SOL`
                            : "Checking..."}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="tabular-mono text-[#657D6B] uppercase">
                          OFFICIAL TREASURY
                        </span>
                        <a
                          href={`https://solscan.io/account/${treasuryWallet}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="tabular-mono font-semibold text-[#EEF7F0] underline decoration-[#39FF14]/40 underline-offset-2 hover:text-[#39FF14]"
                        >
                          {shortenAddress(treasuryWallet)} ↗
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* Primary Direct Pay + Returning Player Restore Actions */}
                  <div className="flex flex-col gap-3">
                    <button
                      type="button"
                      disabled={paying || restoring}
                      onClick={() => void handlePaySolAndUnlock()}
                      className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-[4px] border border-[#FFC933] bg-[#FFC933] px-6 py-4 text-sm font-bold tracking-[0.09em] text-[#140E02] uppercase shadow-[0_0_28px_rgba(255,201,51,0.28)] transition hover:-translate-y-0.5 hover:bg-[#FFD866] active:translate-y-[1px] disabled:opacity-60"
                    >
                      {paying
                        ? "Processing 3 SOL Payment..."
                        : `★ Pay ${priceSol} SOL & Unlock Game`}
                    </button>

                    <button
                      type="button"
                      disabled={paying || restoring}
                      onClick={() => void handleRestoreAccess()}
                      className="btn-ghost w-full cursor-pointer rounded-[4px] px-5 py-3 text-xs font-bold tracking-[0.08em] uppercase disabled:opacity-55"
                    >
                      {restoring
                        ? "Checking On-Chain Payment..."
                        : "Already Paid? Restore Gold Access"}
                    </button>
                  </div>

                  {/* Optional TX Signature Restore Box */}
                  <div className="border-t border-[#39FF14]/12 pt-3">
                    <button
                      type="button"
                      onClick={() => setShowTxInput((v) => !v)}
                      className="tabular-mono cursor-pointer text-[11px] font-semibold tracking-[0.12em] text-[#9BB3A1] underline decoration-[#39FF14]/40 underline-offset-4 hover:text-[#7CFF6B]"
                    >
                      {showTxInput
                        ? "Hide TX signature input"
                        : "Paid earlier? Verify using your Solana TX signature"}
                    </button>

                    {showTxInput && (
                      <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
                        <input
                          type="text"
                          value={txSignatureInput}
                          onChange={(e) => setTxSignatureInput(e.target.value)}
                          placeholder="Paste Solana payment TX signature"
                          className="tabular-mono flex-1 rounded-[4px] border border-[#39FF14]/25 bg-[#060B07] px-3 py-2 text-xs text-[#EEF7F0] placeholder:text-[#657D6B] focus:border-[#FFC933] focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={
                            restoring ||
                            paying ||
                            txSignatureInput.trim().length < 32
                          }
                          onClick={() =>
                            void handleRestoreAccess(txSignatureInput)
                          }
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
                  <div>{statusInfo}</div>
                  {pendingTx && (
                    <a
                      href={`https://solscan.io/tx/${pendingTx}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="tabular-mono mt-1 inline-block text-[11px] text-[#FFC933] underline"
                    >
                      View pending TX on Solscan ↗
                    </a>
                  )}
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
              DIRECT ON-CHAIN SOLANA PAYMENT · RECIPIENT{" "}
              <span className="text-[#9BB3A1]">
                {shortenAddress(treasuryWallet)}
              </span>{" "}
              · VERIFIED AUTOMATICALLY ON MAINNET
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
