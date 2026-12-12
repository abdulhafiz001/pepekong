"use client";

import { useState } from "react";
import { PEPEKONG } from "@/lib/pepekong";

export function LiveChartSection() {
  const [chartLoaded, setChartLoaded] = useState(false);

  return (
    <div className="overflow-hidden rounded-[4px] border border-[#39FF14]/25 bg-[#0B130D]">
      {/* Top terminal bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#39FF14]/15 bg-[#0E1911] px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#39FF14] animate-pulse" />
          <span className="tabular-mono text-xs font-bold tracking-[0.14em] text-[#EEF7F0] uppercase">
            $PEPEKONG / SOL · LIVE MARKET FEED
          </span>
        </div>
        <a
          href={PEPEKONG.links.dexscreener}
          target="_blank"
          rel="noopener noreferrer"
          className="tabular-mono text-xs font-semibold text-[#7CFF6B] underline decoration-[#39FF14]/40 underline-offset-4 transition-colors hover:text-[#39FF14]"
        >
          Open full pair on DexScreener ↗
        </a>
      </div>

      {/* Lazy-load chart viewport (keeps mobile browsing instant!) */}
      {chartLoaded ? (
        <div className="relative h-[460px] w-full sm:h-[540px]">
          <iframe
            title="PepeKong DexScreener Live Chart"
            src={`https://dexscreener.com/solana/${PEPEKONG.ca}?embed=1&theme=dark&trades=0&info=0`}
            className="h-full w-full border-0"
            loading="lazy"
          />
        </div>
      ) : (
        <div className="relative flex flex-col items-center justify-center px-6 py-16 text-center sm:py-20">
          {/* Decorative inline SVG rising green candlestick preview */}
          <svg
            aria-hidden="true"
            viewBox="0 0 600 140"
            className="pointer-events-none mb-6 h-24 w-full max-w-lg opacity-65 sm:h-28"
            fill="none"
          >
            <line x1="0" y1="30" x2="600" y2="30" stroke="#39FF14" strokeOpacity="0.1" strokeDasharray="4 6" />
            <line x1="0" y1="70" x2="600" y2="70" stroke="#39FF14" strokeOpacity="0.1" strokeDasharray="4 6" />
            <line x1="0" y1="110" x2="600" y2="110" stroke="#39FF14" strokeOpacity="0.1" strokeDasharray="4 6" />
            {/* Stylized rising green candles */}
            {[
              { x: 48, top: 86, h: 32, wickTop: 76, wickBot: 126, green: true },
              { x: 96, top: 92, h: 20, wickTop: 82, wickBot: 120, green: false },
              { x: 144, top: 72, h: 34, wickTop: 62, wickBot: 112, green: true },
              { x: 192, top: 60, h: 28, wickTop: 48, wickBot: 96, green: true },
              { x: 240, top: 68, h: 22, wickTop: 58, wickBot: 98, green: false },
              { x: 288, top: 46, h: 38, wickTop: 34, wickBot: 92, green: true },
              { x: 336, top: 38, h: 26, wickTop: 28, wickBot: 72, green: true },
              { x: 384, top: 44, h: 18, wickTop: 34, wickBot: 68, green: false },
              { x: 432, top: 24, h: 34, wickTop: 14, wickBot: 64, green: true },
              { x: 480, top: 16, h: 28, wickTop: 8, wickBot: 50, green: true },
              { x: 528, top: 10, h: 24, wickTop: 4, wickBot: 42, green: true },
            ].map((c, idx) => (
              <g key={idx}>
                <line
                  x1={c.x + 8}
                  y1={c.wickTop}
                  x2={c.x + 8}
                  y2={c.wickBot}
                  stroke={c.green ? "#39FF14" : "#FFC933"}
                  strokeWidth="2"
                />
                <rect
                  x={c.x}
                  y={c.top}
                  width="16"
                  height={c.h}
                  rx="2"
                  fill={c.green ? "#39FF14" : "#FFC933"}
                  fillOpacity={c.green ? "0.85" : "0.75"}
                />
              </g>
            ))}
          </svg>

          <p className="max-w-md text-sm text-[#9BB3A1] sm:text-base">
            The embedded chart loads only on demand so PepeKong opens instantaneously
            on mobile data and Telegram in-app browsers.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setChartLoaded(true)}
              className="btn-neon cursor-pointer rounded-[4px] px-6 py-3 text-sm font-bold tracking-[0.08em] uppercase"
            >
              Load Live Chart
            </button>
            <a
              href={PEPEKONG.links.dexscreener}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ghost rounded-[4px] px-5 py-3 text-sm font-bold tracking-[0.08em] uppercase"
            >
              View on DexScreener ↗
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
