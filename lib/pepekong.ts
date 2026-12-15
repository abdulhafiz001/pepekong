export const PEPEKONG = {
  name: "PepeKong",
  ticker: "$PEPEKONG",
  chain: "Solana",
  tagline: "King of the Crypto Jungle",
  launchBanner: "PepeKong has launched — get ready to ape PepeKong",
  ca: "3ttAXdqca9Fz6PCDQAZWeXh5YQ8wicLMFvQvEEXLPwZr",
  shortCa: "3ttAXd...PwZr",
  gold: {
    minSol: 3,
    /** Allow 2% swap fee / price-tick buffer so an exact 3 SOL swap passes reliably */
    effectiveMinSol: 2.94,
    gameTitle: "NIGHT LEAP",
    gameSubtitle: "PepeKong Rooftop Rush",
    posterPath: "/game/pepekong-poster.jpg",
  },
  links: {
    twitter: "https://x.com/PepekongX",
    telegram: "https://t.me/pepkongAi",
    dexscreener:
      "https://dexscreener.com/solana/3ttAXdqca9Fz6PCDQAZWeXh5YQ8wicLMFvQvEEXLPwZr",
    jupiter:
      "https://jup.ag/swap/SOL-3ttAXdqca9Fz6PCDQAZWeXh5YQ8wicLMFvQvEEXLPwZr",
    solscan:
      "https://solscan.io/token/3ttAXdqca9Fz6PCDQAZWeXh5YQ8wicLMFvQvEEXLPwZr",
    rugcheck:
      "https://rugcheck.xyz/tokens/3ttAXdqca9Fz6PCDQAZWeXh5YQ8wicLMFvQvEEXLPwZr",
  },
} as const;

export const TOKENOMICS_CARDS = [
  {
    index: "01",
    label: "TOTAL SUPPLY",
    value: "1,000,000,000",
    sub: "$PEPEKONG",
    description:
      "Fixed hard-capped supply minted once on Solana. Zero hidden inflation, zero team drip.",
    accent: "neon" as const,
  },
  {
    index: "02",
    label: "LIQUIDITY",
    value: "100% BURNED",
    sub: "PERMANENTLY LOCKED",
    description:
      "Liquidity pool tokens burned on-chain so the jungle stays deep and unruggable.",
    accent: "gold" as const,
  },
  {
    index: "03",
    label: "BUY / SELL TAX",
    value: "0% / 0%",
    sub: "NO HIDDEN FEES",
    description:
      "Pure frictionless Solana trading. Keep every token you ape without tax skimming.",
    accent: "neon" as const,
  },
  {
    index: "04",
    label: "AUTHORITY",
    value: "REVOKED",
    sub: "MINT & FREEZE OFF",
    description:
      "Contract ownership renounced. Every holder can verify the mint directly on Solscan or RugCheck.",
    accent: "gold" as const,
  },
] as const;

export const HOW_TO_BUY_STEPS = [
  {
    step: "01",
    title: "Install a Solana Wallet",
    description:
      "Download Phantom or Solflare on your phone or browser from their official site. Write your recovery phrase on paper and never share it with anyone.",
    ctaLabel: "Get Phantom",
    ctaHref: "https://phantom.app/",
  },
  {
    step: "02",
    title: "Fund with SOL",
    description:
      "Buy SOL on Binance, Coinbase, Kraken, or directly inside your wallet, then send it to your Solana address. Keep a tiny bit extra for network gas.",
    ctaLabel: "Solana Network",
    ctaHref: "https://solana.com/",
  },
  {
    step: "03",
    title: "Open DexScreener or Jupiter",
    description:
      "Head to DexScreener or Jupiter, connect your wallet, and paste the verified $PEPEKONG contract address so you never touch a fake copycat.",
    ctaLabel: "Open Jupiter",
    ctaHref: PEPEKONG.links.jupiter,
  },
  {
    step: "04",
    title: "Swap & Enter the Jungle",
    description:
      "Choose how much SOL you want to swap, double-check the address ends in PwZr, confirm in your wallet, and welcome to the PepeKong troop.",
    ctaLabel: "Live Chart",
    ctaHref: PEPEKONG.links.dexscreener,
  },
] as const;
