"use client";

import { useEffect, useState } from "react";
import { PEPEKONG } from "@/lib/pepekong";

interface MarketStats {
  priceUsd?: string;
  priceChange24h?: number;
  fdv?: number;
  volume24h?: number;
  liquidityUsd?: number;
  loaded: boolean;
}

function formatCompactUsd(num?: number): string {
  if (num === undefined || Number.isNaN(num) || num <= 0) return "—";
  if (num >= 1_000_000_000) return `$${(num / 1_000_000_000).toFixed(2)}B`;
  if (num >= 1_000_000) return `$${(num / 1_000_000).toFixed(2)}M`;
  if (num >= 1_000) return `$${(num / 1_000).toFixed(1)}K`;
  return `$${num.toFixed(0)}`;
}

function formatPrice(price?: string): string {
  if (!price) return "—";
  const val = Number(price);
  if (Number.isNaN(val) || val <= 0) return "—";
  if (val < 0.0001) return `$${val.toFixed(7)}`;
  if (val < 0.01) return `$${val.toFixed(5)}`;
  if (val < 1) return `$${val.toFixed(4)}`;
  return `$${val.toFixed(2)}`;
}

export function LiveTickerBar() {
  const [stats, setStats] = useState<MarketStats>({ loaded: false });

  useEffect(() => {
    let active = true;
    async function fetchPair() {
      try {
        const res = await fetch(
          `https://api.dexscreener.com/latest/dex/tokens/${PEPEKONG.ca}`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const data = await res.json();
        const pairs = Array.isArray(data?.pairs) ? data.pairs : [];
        if (!active || pairs.length === 0) {
          if (active) setStats({ loaded: true });
          return;
        }
        // Pick the pair with highest liquidity
        const best = pairs.sort(
          (a: { liquidity?: { usd?: number } }, b: { liquidity?: { usd?: number } }) =>
            (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0)
        )[0];

        setStats({
          priceUsd: best.priceUsd,
          priceChange24h: best.priceChange?.h24,
          fdv: best.marketCap ?? best.fdv,
          volume24h: best.volume?.h24,
          liquidityUsd: best.liquidity?.usd,
          loaded: true,
        });
      } catch {
        if (active) setStats({ loaded: true });
      }
    }

    fetchPair();
    const interval = setInterval(fetchPair, 45_000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const change = stats.priceChange24h;
  const changeText =
    change !== undefined && !Number.isNaN(change)
      ? `${change >= 0 ? "+" : ""}${change.toFixed(1)}%`
      : "LIVE";
  const changeColor =
    change === undefined
      ? "text-[#7CFF6B]"
      : change >= 0
        ? "text-[#39FF14]"
        : "text-[#FF5A47]";

  const items = [
    { label: "PRICE", value: formatPrice(stats.priceUsd), color: "text-[#EEF7F0]" },
    { label: "24H", value: changeText, color: changeColor },
    { label: "MARKET CAP", value: formatCompactUsd(stats.fdv), color: "text-[#EEF7F0]" },
    { label: "24H VOL", value: formatCompactUsd(stats.volume24h), color: "text-[#EEF7F0]" },
    { label: "LIQUIDITY", value: formatCompactUsd(stats.liquidityUsd), color: "text-[#FFC933]" },
    { label: "TAX", value: "0% / 0%", color: "text-[#7CFF6B]" },
  ];

  return (
    <div className="sticky top-16 z-40 w-full border-b border-[#39FF14]/15 bg-[#08100A]/92 backdrop-blur-md">
      <div className="shell overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="tabular-mono flex min-w-max items-center divide-x divide-[#39FF14]/15 text-[11px] sm:text-xs">
          {items.map((item) => (
            <div
              key={item.label}
              className="flex items-center gap-2 px-3.5 py-2 first:pl-0"
            >
              <span className="tracking-[0.16em] text-[#657D6B] uppercase">
                {item.label}
              </span>
              <span className={`font-bold ${item.color}`}>{item.value}</span>
            </div>
          ))}
          <a
            href={PEPEKONG.links.dexscreener}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-auto flex items-center gap-2 pl-4 py-2 text-[#7CFF6B] transition-colors hover:text-[#39FF14]"
          >
            <span className="h-2 w-2 rounded-full bg-[#39FF14] animate-pulse" />
            <span className="tracking-[0.14em] uppercase font-semibold">
              DEXSCREENER ↗
            </span>
          </a>
        </div>
      </div>
    </div>
  );
}
