import Image from "next/image";
import { ContractCopyBar } from "@/components/ContractCopyBar";
import { GoldMemberSection } from "@/components/GoldMemberSection";
import { HeroMascot } from "@/components/HeroMascot";
import { JungleBackground } from "@/components/JungleBackground";
import { LiveChartSection } from "@/components/LiveChartSection";
import { LiveTickerBar } from "@/components/LiveTickerBar";
import { Navbar } from "@/components/Navbar";
import { RevealOnScroll } from "@/components/RevealOnScroll";
import {
  JungleWaveDivider,
  TacticalRidgeDivider,
} from "@/components/SvgDividers";
import {
  HOW_TO_BUY_STEPS,
  PEPEKONG,
  TOKENOMICS_CARDS,
} from "@/lib/pepekong";

function StepIcon({ step }: { step: string }) {
  switch (step) {
    case "01":
      return (
        <svg
          className="h-5 w-5 text-[#39FF14]"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <path d="M16 12h4" />
          <circle cx="16" cy="12" r="1" fill="currentColor" />
        </svg>
      );
    case "02":
      return (
        <svg
          className="h-5 w-5 text-[#FFC933]"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4 7h14l2-3H6L4 7z" />
          <path d="M4 12h16l-2 3H6l-2-3z" />
          <path d="M4 17h14l2 3H6l-2-3z" />
        </svg>
      );
    case "03":
      return (
        <svg
          className="h-5 w-5 text-[#39FF14]"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
          <path d="M8 11h6M11 8v6" />
        </svg>
      );
    default:
      return (
        <svg
          className="h-5 w-5 text-[#FFC933]"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
        </svg>
      );
  }
}

export default function Home() {
  return (
    <>
      <a
        href="#home"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-[4px] focus:bg-[#39FF14] focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-[#041106]"
      >
        Skip to content
      </a>

      <JungleBackground />
      <Navbar />
      <LiveTickerBar />

      <main className="flex-1">
        {/* ================================================================
            HERO SECTION
        ================================================================= */}
        <section
          id="home"
          className="relative overflow-hidden py-10 sm:py-16 lg:py-22"
        >
          <div className="shell grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-16">
            {/* Hero Copy Column */}
            <div className="order-2 flex flex-col items-start lg:order-1">
              <div className="tabular-mono mb-3 inline-flex items-center gap-2 rounded-[4px] border border-[#39FF14]/30 bg-[#0B130D]/90 px-3 py-1 text-[11px] font-semibold tracking-[0.2em] text-[#7CFF6B] uppercase">
                <span className="h-2 w-2 rounded-full bg-[#39FF14] animate-pulse" />
                SOLANA · LIVE LAUNCH · MEMECOIN
              </div>

              <h1 className="text-[clamp(3.15rem,9.5vw,6.25rem)] font-bold leading-[0.95] tracking-[-0.04em] uppercase">
                <span className="text-[#EEF7F0]">PEPE</span>
                <span
                  className="text-[#39FF14]"
                  style={{
                    textShadow: "0 0 36px rgba(57, 255, 20, 0.32)",
                  }}
                >
                  KONG
                </span>
              </h1>

              {/* Ticker + Vibe Pill Row */}
              <div className="mt-3 mb-5 flex flex-wrap items-center gap-2.5">
                <span className="tabular-mono inline-block rounded-[4px] border border-[#39FF14]/35 bg-[#0B130D] px-3 py-1 text-sm font-bold tracking-[0.06em] text-[#7CFF6B] sm:text-base">
                  {PEPEKONG.ticker}
                </span>
                <span className="tabular-mono inline-flex items-center gap-1.5 rounded-[4px] border border-[#FFC933]/35 bg-[#FFC933]/10 px-3 py-1 text-xs font-bold tracking-[0.12em] text-[#FFC933] uppercase">
                  <svg
                    className="h-3.5 w-3.5"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z" />
                  </svg>
                  {PEPEKONG.tagline}
                </span>
              </div>

              <p className="mb-6 max-w-[54ch] text-base leading-relaxed text-[#9BB3A1] sm:text-lg">
                <strong className="font-semibold text-[#EEF7F0]">
                  PepeKong has launched — get ready to ape PepeKong.
                </strong>{" "}
                Born from meme royalty and silverback chaos on Solana. No yield
                gimmicks, no smoke: verified contract, burned liquidity, 0% tax,
                and pure jungle dominance on one screen.
              </p>

              {/* Copyable CA Card */}
              <ContractCopyBar />

              {/* Primary CTA Row */}
              <div className="mt-6 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
                <a
                  href={PEPEKONG.links.jupiter}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-neon inline-flex items-center justify-center gap-2 rounded-[4px] px-6 py-3.5 text-sm font-bold tracking-[0.08em] uppercase"
                >
                  <span>Buy {PEPEKONG.ticker}</span>
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M7 17L17 7M7 7h10v10" />
                  </svg>
                </a>

                <a
                  href="#gold-member"
                  className="inline-flex items-center justify-center gap-2 rounded-[4px] border border-[#FFC933] bg-[#FFC933] px-5 py-3.5 text-sm font-bold tracking-[0.08em] text-[#140E02] uppercase shadow-[0_0_24px_rgba(255,201,51,0.22)] transition hover:-translate-y-0.5 hover:bg-[#FFD866] active:translate-y-[1px]"
                >
                  ★ Become a Gold Member
                </a>

                <a
                  href={PEPEKONG.links.dexscreener}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-ghost inline-flex items-center justify-center gap-2 rounded-[4px] px-5 py-3.5 text-sm font-bold tracking-[0.08em] uppercase"
                >
                  DexScreener Chart
                </a>
              </div>
            </div>

            {/* Hero Mascot Showcase Column (appears first on mobile!) */}
            <div className="order-1 lg:order-2">
              <HeroMascot />
            </div>
          </div>
        </section>

        {/* ================================================================
            GOLD MEMBER EARLY ACCESS + NIGHT LEAP GAME PORTAL
        ================================================================= */}
        <TacticalRidgeDivider accent="gold" />
        <GoldMemberSection />

        {/* Custom Wavy SVG Transition */}
        <JungleWaveDivider accent="neon" bottomBg="#09110B" />

        {/* ================================================================
            ABOUT / LORE SECTION
        ================================================================= */}
        <section
          id="lore"
          className="relative bg-[#09110B] py-16 sm:py-22 lg:py-26"
        >
          <div className="shell">
            <RevealOnScroll>
              <div className="mb-10 sm:mb-12">
                <span className="tabular-mono mb-2.5 block text-[11px] font-semibold tracking-[0.22em] text-[#7CFF6B] uppercase">
                  01 // THE LEGEND
                </span>
                <h2 className="text-3xl font-bold tracking-[-0.02em] text-[#EEF7F0] uppercase sm:text-4xl lg:text-[2.65rem]">
                  King of the{" "}
                  <span className="text-[#FFC933]">Crypto Jungle</span>
                </h2>
              </div>
            </RevealOnScroll>

            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-14">
              {/* Bespoke Generated PepeKong Throne Illustration */}
              <RevealOnScroll>
                <div className="group relative overflow-hidden rounded-[4px] border border-[#39FF14]/30 bg-[#0B130D] p-2 shadow-[0_20px_60px_rgba(0,0,0,0.55)]">
                  {/* Corner accents */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 left-0 z-10 h-5 w-5 border-t-2 border-l-2 border-[#39FF14]"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute right-0 bottom-0 z-10 h-5 w-5 border-r-2 border-b-2 border-[#FFC933]"
                  />

                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[3px]">
                    <Image
                      src="/images/pepekong-jungle.jpg"
                      alt="PepeKong sitting on his emerald jungle throne overlooking green candles"
                      fill
                      sizes="(max-width: 1024px) 100vw, 48vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060B07]/80 via-transparent to-transparent" />
                    <div className="tabular-mono absolute right-3 bottom-3 left-3 flex items-center justify-between text-[10px] font-semibold tracking-[0.16em] text-[#EEF7F0]/90 uppercase">
                      <span>SECTOR 01 // EMERALD THRONE</span>
                      <span className="text-[#39FF14]">SOLANA MAINNET</span>
                    </div>
                  </div>
                </div>
              </RevealOnScroll>

              {/* Lore Storytelling Copy */}
              <RevealOnScroll delayMs={120}>
                <div className="space-y-5 text-base leading-relaxed text-[#9BB3A1] sm:text-[1.05rem]">
                  <p>
                    Every cycle, the swamp spits out a thousand copycat frogs
                    and paper-handed pretenders. They croak for an hour, chase
                    tiny puddles, and vanish before the first red wick hits the
                    chart.
                  </p>
                  <p>
                    <strong className="font-semibold text-[#EEF7F0]">
                      PepeKong didn&apos;t climb out of the mud — he tore the
                      whole canopy down.
                    </strong>{" "}
                    Fusing the sharpest meme DNA on the internet with pure
                    silverback conviction, PepeKong marched straight onto Solana
                    with one mission: turn the loudest degenerate troop in
                    crypto into an unstoppable jungle empire.
                  </p>
                  <p>
                    When the troop apes together, the floor shakes. No bloated
                    roadmaps written by suits, no shady dev wallets draining the
                    pool — just fast Solana blocks, green candles piercing the
                    canopy, and a meme built to outlast the tourists.
                  </p>

                  {/* Signature Manifesto Callout matching reference site's gold rail */}
                  <div className="mt-6 rounded-[4px] border border-[#FFC933]/25 border-l-[3px] border-l-[#FFC933] bg-[#111D14] px-5 py-4 text-[#EEF7F0]">
                    <p className="text-base font-bold leading-snug sm:text-lg">
                      &ldquo;Other memes beg for attention. PepeKong takes the
                      crown and makes the whole jungle watch.&rdquo;
                    </p>
                    <span className="tabular-mono mt-2 block text-[11px] tracking-[0.16em] text-[#FFC933] uppercase">
                      — THE PEPEKONG MANIFESTO
                    </span>
                  </div>
                </div>
              </RevealOnScroll>
            </div>
          </div>
        </section>

        {/* Flipped Wavy SVG Transition back to void */}
        <JungleWaveDivider flip accent="gold" bottomBg="#09110B" />

        {/* ================================================================
            TOKENOMICS SECTION
        ================================================================= */}
        <section id="tokenomics" className="relative py-16 sm:py-22 lg:py-26">
          <div className="shell">
            <RevealOnScroll>
              <div className="mb-10 flex flex-col justify-between gap-4 sm:mb-12 md:flex-row md:items-end">
                <div>
                  <span className="tabular-mono mb-2.5 block text-[11px] font-semibold tracking-[0.22em] text-[#7CFF6B] uppercase">
                    02 // TOKENOMICS
                  </span>
                  <h2 className="text-3xl font-bold tracking-[-0.02em] text-[#EEF7F0] uppercase sm:text-4xl lg:text-[2.65rem]">
                    Clean Numbers.{" "}
                    <span className="text-[#39FF14]">Zero Nonsense.</span>
                  </h2>
                </div>
                <p className="max-w-md text-sm text-[#9BB3A1] sm:text-base">
                  Everything on-chain, verifiable in seconds. Built for fast
                  Solana liquidity and transparent community ownership.
                </p>
              </div>
            </RevealOnScroll>

            {/* 4-Card Tactical Breakdown Grid */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {TOKENOMICS_CARDS.map((card, i) => (
                <RevealOnScroll key={card.index} delayMs={i * 75}>
                  <div
                    className={`group flex h-full flex-col rounded-[4px] border border-[#39FF14]/18 bg-[#0B130D] p-5 transition-all duration-200 hover:-translate-y-1 hover:bg-[#111D14] ${
                      card.accent === "gold"
                        ? "border-t-2 border-t-[#FFC933] hover:border-[#FFC933]/50"
                        : "border-t-2 border-t-[#39FF14] hover:border-[#39FF14]/55"
                    }`}
                  >
                    <div className="tabular-mono mb-4 flex items-center justify-between text-[11px] tracking-[0.18em]">
                      <span
                        className={
                          card.accent === "gold"
                            ? "text-[#FFC933]"
                            : "text-[#7CFF6B]"
                        }
                      >
                        {`${card.index} //`}
                      </span>
                      <span className="text-[#657D6B] uppercase">
                        {card.label}
                      </span>
                    </div>

                    <div className="tabular-mono text-2xl font-bold tracking-tight text-[#EEF7F0] sm:text-[1.65rem]">
                      {card.value}
                    </div>
                    <div
                      className={`tabular-mono mt-1 text-xs font-semibold tracking-[0.14em] uppercase ${
                        card.accent === "gold"
                          ? "text-[#FFC933]"
                          : "text-[#39FF14]"
                      }`}
                    >
                      {card.sub}
                    </div>

                    <p className="mt-4 text-sm leading-relaxed text-[#9BB3A1]">
                      {card.description}
                    </p>
                  </div>
                </RevealOnScroll>
              ))}
            </div>

            {/* Fair Launch Visual Allocation Bar + Audit Verification Strip */}
            <RevealOnScroll delayMs={180}>
              <div className="mt-6 rounded-[4px] border border-[#39FF14]/22 bg-[#0B130D] p-5 sm:p-6">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="tabular-mono text-xs font-bold tracking-[0.16em] text-[#EEF7F0] uppercase">
                      100% COMMUNITY &amp; LIQUIDITY ALLOCATION
                    </span>
                    <p className="mt-0.5 text-xs text-[#9BB3A1]">
                      No private presale. No VC unlock cliffs. Everyone enters
                      the jungle through the same open Solana pool.
                    </p>
                  </div>
                  <span className="tabular-mono rounded-[4px] border border-[#39FF14]/35 bg-[#39FF14]/10 px-2.5 py-1 text-xs font-bold text-[#39FF14]">
                    100% FAIR LAUNCH
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="h-3 w-full overflow-hidden rounded-[2px] border border-[#39FF14]/25 bg-[#060B07] p-0.5">
                  <div
                    className="h-full w-full rounded-[1px]"
                    style={{
                      background:
                        "linear-gradient(90deg, #10B981 0%, #39FF14 68%, #FFC933 100%)",
                    }}
                  />
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#39FF14]/12 pt-4">
                  <span className="tabular-mono text-[11px] tracking-[0.14em] text-[#657D6B] uppercase">
                    DON&apos;T TRUST — VERIFY ON-CHAIN:
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={PEPEKONG.links.solscan}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-ghost tabular-mono rounded-[4px] px-3 py-1.5 text-xs font-semibold uppercase"
                    >
                      Solscan ↗
                    </a>
                    <a
                      href={PEPEKONG.links.rugcheck}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-ghost tabular-mono rounded-[4px] px-3 py-1.5 text-xs font-semibold uppercase"
                    >
                      RugCheck ↗
                    </a>
                    <a
                      href={PEPEKONG.links.dexscreener}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-ghost tabular-mono rounded-[4px] px-3 py-1.5 text-xs font-semibold uppercase"
                    >
                      DexScreener ↗
                    </a>
                  </div>
                </div>
              </div>
            </RevealOnScroll>
          </div>
        </section>

        <TacticalRidgeDivider accent="neon" />

        {/* ================================================================
            LIVE CHART SECTION (Mobile-friendly lazy embed like WildCatCoin)
        ================================================================= */}
        <section id="chart" className="relative py-14 sm:py-20">
          <div className="shell">
            <RevealOnScroll>
              <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div>
                  <span className="tabular-mono mb-2 block text-[11px] font-semibold tracking-[0.22em] text-[#7CFF6B] uppercase">
                    03 // MARKET RADAR
                  </span>
                  <h2 className="text-3xl font-bold tracking-[-0.02em] text-[#EEF7F0] uppercase sm:text-4xl">
                    Live <span className="text-[#39FF14]">Chart</span>
                  </h2>
                </div>
                <p className="text-sm text-[#9BB3A1]">
                  Real-time Solana pair candles powered by DexScreener.
                </p>
              </div>
            </RevealOnScroll>

            <RevealOnScroll delayMs={100}>
              <LiveChartSection />
            </RevealOnScroll>
          </div>
        </section>

        {/* Custom Wavy SVG Transition */}
        <JungleWaveDivider accent="neon" bottomBg="#09110B" />

        {/* ================================================================
            HOW TO BUY SECTION
        ================================================================= */}
        <section
          id="how-to-buy"
          className="relative bg-[#09110B] py-16 sm:py-22 lg:py-26"
        >
          <div className="shell">
            <RevealOnScroll>
              <div className="mb-10 sm:mb-12">
                <span className="tabular-mono mb-2.5 block text-[11px] font-semibold tracking-[0.22em] text-[#7CFF6B] uppercase">
                  04 // ENTER THE JUNGLE
                </span>
                <h2 className="text-3xl font-bold tracking-[-0.02em] text-[#EEF7F0] uppercase sm:text-4xl lg:text-[2.65rem]">
                  How to Buy{" "}
                  <span className="text-[#FFC933]">{PEPEKONG.ticker}</span>
                </h2>
                <p className="mt-3 max-w-xl text-sm text-[#9BB3A1] sm:text-base">
                  New to Solana memecoins? Go from zero to holding PepeKong in
                  under two minutes with four simple steps.
                </p>
              </div>
            </RevealOnScroll>

            {/* 4-Step Tactical Grid matching WildCatCoin's .steps */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {HOW_TO_BUY_STEPS.map((item, idx) => (
                <RevealOnScroll key={item.step} delayMs={idx * 80}>
                  <article className="group flex h-full flex-col rounded-[4px] border border-[#39FF14]/18 border-t-2 border-t-[#39FF14] bg-[#0B130D] p-5 transition-all duration-200 hover:-translate-y-1 hover:border-[#39FF14]/50 hover:bg-[#111D14]">
                    <div className="mb-4 flex items-center justify-between">
                      <span className="tabular-mono text-xs font-bold tracking-[0.2em] text-[#7CFF6B] uppercase">
                        STEP {item.step}
                      </span>
                      <span className="flex h-9 w-9 items-center justify-center rounded-[4px] border border-[#39FF14]/20 bg-[#060B07] transition-transform duration-200 group-hover:scale-105">
                        <StepIcon step={item.step} />
                      </span>
                    </div>

                    <h3 className="mb-2.5 text-lg font-bold text-[#EEF7F0]">
                      {item.title}
                    </h3>

                    <p className="mb-5 flex-1 text-sm leading-relaxed text-[#9BB3A1]">
                      {item.description}
                    </p>

                    <a
                      href={item.ctaHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="tabular-mono inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.1em] text-[#7CFF6B] uppercase transition-colors hover:text-[#39FF14]"
                    >
                      {item.ctaLabel}
                      <span aria-hidden="true">↗</span>
                    </a>
                  </article>
                </RevealOnScroll>
              ))}
            </div>

            {/* Quick Action Strip under How to Buy */}
            <RevealOnScroll delayMs={160}>
              <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-[4px] border border-[#39FF14]/25 bg-[#0B130D] p-4 sm:p-5 lg:flex-row lg:items-center">
                <ContractCopyBar compact />
                <div className="flex w-full flex-wrap gap-3 sm:w-auto">
                  <a
                    href={PEPEKONG.links.jupiter}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-neon flex-1 rounded-[4px] px-5 py-2.5 text-center text-xs font-bold tracking-[0.08em] uppercase sm:flex-none sm:text-sm"
                  >
                    Swap on Jupiter ↗
                  </a>
                  <a
                    href={PEPEKONG.links.dexscreener}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-ghost flex-1 rounded-[4px] px-5 py-2.5 text-center text-xs font-bold tracking-[0.08em] uppercase sm:flex-none sm:text-sm"
                  >
                    DexScreener ↗
                  </a>
                </div>
              </div>
            </RevealOnScroll>
          </div>
        </section>

        <JungleWaveDivider flip accent="neon" bottomBg="#09110B" />

        {/* ================================================================
            COMMUNITY & DISCLAIMER SECTION
        ================================================================= */}
        <section id="community" className="relative py-16 sm:py-22">
          <div className="shell">
            <RevealOnScroll>
              <div className="mb-10">
                <span className="tabular-mono mb-2.5 block text-[11px] font-semibold tracking-[0.22em] text-[#7CFF6B] uppercase">
                  05 // JOIN THE TROOP
                </span>
                <h2 className="text-3xl font-bold tracking-[-0.02em] text-[#EEF7F0] uppercase sm:text-4xl lg:text-[2.65rem]">
                  Where the{" "}
                  <span className="text-[#39FF14]">Jungle Lives</span>
                </h2>
                <p className="mt-2.5 max-w-xl text-sm text-[#9BB3A1] sm:text-base">
                  Stick to the official channels below. Meme raids, live chart
                  calls, and community drops happen here first.
                </p>
              </div>
            </RevealOnScroll>

            {/* 3 Official Community Cards */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {/* X / Twitter */}
              <RevealOnScroll delayMs={0}>
                <a
                  href={PEPEKONG.links.twitter}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex h-full items-start justify-between gap-4 rounded-[4px] border border-[#39FF14]/20 bg-[#0B130D] p-5 transition-all duration-200 hover:-translate-y-1 hover:border-[#39FF14] hover:bg-[#111D14]"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[4px] border border-[#39FF14]/25 bg-[#060B07] text-[#EEF7F0] transition-colors group-hover:border-[#39FF14] group-hover:text-[#39FF14]">
                      <svg
                        className="h-5 w-5"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-[#EEF7F0] group-hover:text-[#39FF14]">
                        X / Twitter
                      </h3>
                      <p className="mt-1 text-sm text-[#9BB3A1]">
                        Official announcements, raid alerts &amp; meme firepower.
                      </p>
                      <span className="tabular-mono mt-2.5 inline-block text-xs text-[#7CFF6B]">
                        @PepekongX
                      </span>
                    </div>
                  </div>
                  <span className="tabular-mono text-lg text-[#657D6B] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#39FF14]">
                    ↗
                  </span>
                </a>
              </RevealOnScroll>

              {/* Telegram */}
              <RevealOnScroll delayMs={80}>
                <a
                  href={PEPEKONG.links.telegram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex h-full items-start justify-between gap-4 rounded-[4px] border border-[#39FF14]/20 bg-[#0B130D] p-5 transition-all duration-200 hover:-translate-y-1 hover:border-[#39FF14] hover:bg-[#111D14]"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[4px] border border-[#39FF14]/25 bg-[#060B07] text-[#EEF7F0] transition-colors group-hover:border-[#39FF14] group-hover:text-[#39FF14]">
                      <svg
                        className="h-5 w-5"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-[#EEF7F0] group-hover:text-[#39FF14]">
                        Telegram
                      </h3>
                      <p className="mt-1 text-sm text-[#9BB3A1]">
                        Main troop chat, buy bot live feed &amp; 24/7 jungle
                        energy.
                      </p>
                      <span className="tabular-mono mt-2.5 inline-block text-xs text-[#7CFF6B]">
                        t.me/pepkongAi
                      </span>
                    </div>
                  </div>
                  <span className="tabular-mono text-lg text-[#657D6B] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#39FF14]">
                    ↗
                  </span>
                </a>
              </RevealOnScroll>

              {/* DexScreener */}
              <RevealOnScroll delayMs={160}>
                <a
                  href={PEPEKONG.links.dexscreener}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex h-full items-start justify-between gap-4 rounded-[4px] border border-[#FFC933]/25 bg-[#0B130D] p-5 transition-all duration-200 hover:-translate-y-1 hover:border-[#FFC933] hover:bg-[#111D14]"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[4px] border border-[#FFC933]/30 bg-[#060B07] text-[#FFC933] transition-colors group-hover:border-[#FFC933]">
                      <svg
                        className="h-5 w-5"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M3 3v18h18" />
                        <path d="m7 14 4-4 3 3 5-6" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-[#EEF7F0] group-hover:text-[#FFC933]">
                        DexScreener
                      </h3>
                      <p className="mt-1 text-sm text-[#9BB3A1]">
                        Real-time price candles, holder flow &amp; instant buy
                        links.
                      </p>
                      <span className="tabular-mono mt-2.5 inline-block text-xs text-[#FFC933]">
                        {PEPEKONG.shortCa}
                      </span>
                    </div>
                  </div>
                  <span className="tabular-mono text-lg text-[#657D6B] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#FFC933]">
                    ↗
                  </span>
                </a>
              </RevealOnScroll>
            </div>

            <div className="my-12">
              <TacticalRidgeDivider accent="gold" />
            </div>

            {/* Risk Notice / Meme Coin Disclaimer matching reference site */}
            <RevealOnScroll>
              <div className="rounded-[4px] border border-[#FF5A47]/25 border-l-[3px] border-l-[#FF5A47] bg-[#0B130D] p-5 sm:p-6">
                <h3 className="tabular-mono mb-2 text-xs font-bold tracking-[0.2em] text-[#FF5A47] uppercase">
                  RISK NOTICE &amp; DISCLAIMER
                </h3>
                <p className="text-sm leading-relaxed text-[#9BB3A1]">
                  <strong className="text-[#EEF7F0]">{PEPEKONG.ticker}</strong>{" "}
                  is a community-driven memecoin created purely for
                  entertainment with no intrinsic value, no financial backing,
                  and no expectation of financial return. Nothing on this
                  website constitutes financial, legal, or investment advice.
                </p>
                <p className="mt-2.5 text-sm leading-relaxed text-[#9BB3A1]">
                  Solana memecoins are highly volatile and carry significant
                  risk. Never spend more than you can afford to lose completely,
                  and always verify the exact contract address (
                  <code className="tabular-mono text-xs text-[#EEF7F0]">
                    {PEPEKONG.ca}
                  </code>
                  ) before signing any wallet transaction.
                </p>
              </div>
            </RevealOnScroll>
          </div>
        </section>
      </main>

      {/* ================================================================
          FOOTER
      ================================================================= */}
      <footer className="border-t border-[#39FF14]/15 bg-[#050906] py-8">
        <div className="shell flex flex-col items-center justify-between gap-5 text-center sm:flex-row sm:text-left">
          <div className="flex items-center gap-3">
            <span className="relative h-8 w-8 overflow-hidden rounded-full border border-[#39FF14]/50">
              <Image
                src="/images/logo.jpg"
                alt="PepeKong"
                fill
                sizes="32px"
                className="object-cover"
              />
            </span>
            <div>
              <div className="text-sm font-bold tracking-[0.06em] text-[#EEF7F0] uppercase">
                PEPE<span className="text-[#39FF14]">KONG</span>{" "}
                <span className="tabular-mono text-xs font-normal text-[#657D6B]">
                  {PEPEKONG.ticker}
                </span>
              </div>
              <p className="text-xs text-[#657D6B]">
                King of the Crypto Jungle · Built on Solana
              </p>
            </div>
          </div>

          <div className="tabular-mono flex flex-wrap items-center justify-center gap-5 text-xs text-[#9BB3A1] uppercase">
            <a
              href={PEPEKONG.links.twitter}
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-[#39FF14]"
            >
              X / Twitter
            </a>
            <a
              href={PEPEKONG.links.telegram}
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-[#39FF14]"
            >
              Telegram
            </a>
            <a
              href={PEPEKONG.links.dexscreener}
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-[#39FF14]"
            >
              DexScreener
            </a>
            <a
              href={PEPEKONG.links.solscan}
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-[#39FF14]"
            >
              Solscan
            </a>
          </div>

          <p className="tabular-mono text-[11px] text-[#657D6B]">
            © 2026 PEPEKONG · ALL RIGHTS RESERVED
          </p>
        </div>
      </footer>
    </>
  );
}
