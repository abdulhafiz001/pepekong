"use client";

import { useState } from "react";
import { PEPEKONG } from "@/lib/pepekong";

interface ContractCopyBarProps {
  compact?: boolean;
}

export function ContractCopyBar({ compact = false }: ContractCopyBarProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(PEPEKONG.ca);
      } else {
        throw new Error("Fallback clipboard");
      }
    } catch {
      // Reliable fallback for Telegram / X in-app mobile browsers
      const textarea = document.createElement("textarea");
      textarea.value = PEPEKONG.ca;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }

    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  }

  if (compact) {
    return (
      <div className="relative inline-flex w-full max-w-xl items-center justify-between gap-2 rounded-[4px] border border-[#39FF14]/30 bg-[#0B130D] px-3 py-2 sm:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <span className="tabular-mono shrink-0 text-[10px] font-bold tracking-[0.18em] text-[#FFC933] uppercase">
            CA
          </span>
          <code className="tabular-mono truncate text-xs text-[#EEF7F0] sm:text-sm">
            {PEPEKONG.ca}
          </code>
        </div>
        <div className="relative shrink-0">
          {copied && (
            <span
              role="status"
              className="animate-tooltip-pop tabular-mono pointer-events-none absolute -top-9 left-1/2 whitespace-nowrap rounded-[4px] bg-[#39FF14] px-2.5 py-1 text-[11px] font-bold text-[#041106] shadow-lg"
            >
              Copied!
            </span>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className={`tabular-mono inline-flex items-center gap-1.5 rounded-[4px] px-3 py-1.5 text-xs font-bold tracking-[0.08em] uppercase transition-all ${
              copied
                ? "bg-[#39FF14] text-[#041106]"
                : "bg-[#18291C] text-[#7CFF6B] hover:bg-[#39FF14] hover:text-[#041106]"
            }`}
          >
            {copied ? "Copied ✓" : "Copy"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`w-full max-w-[580px] rounded-[4px] border bg-[#0B130D]/95 p-3.5 transition-colors duration-200 sm:p-4 ${
        copied
          ? "border-[#39FF14] shadow-[0_0_24px_rgba(57,255,20,0.22)]"
          : "border-[#39FF14]/30"
      }`}
    >
      {/* Top label row */}
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="tabular-mono text-[11px] font-semibold tracking-[0.2em] text-[#9BB3A1] uppercase">
          SOLANA CONTRACT ADDRESS
        </span>
        <span className="tabular-mono flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.14em] text-[#7CFF6B] uppercase">
          <span className="h-1.5 w-1.5 rounded-full bg-[#39FF14]" />
          SPL TOKEN · VERIFIED
        </span>
      </div>

      {/* Address + Copy Button */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1 rounded-[4px] border border-[#39FF14]/15 bg-[#060B07] px-3 py-2.5">
          <code className="tabular-mono block truncate text-xs font-medium text-[#EEF7F0] sm:text-[13px]">
            {PEPEKONG.ca}
          </code>
        </div>

        <div className="relative shrink-0">
          {copied && (
            <span
              role="status"
              aria-live="polite"
              className="animate-tooltip-pop tabular-mono pointer-events-none absolute -top-10 left-1/2 z-20 whitespace-nowrap rounded-[4px] border border-[#041106]/20 bg-[#39FF14] px-3 py-1 text-xs font-bold text-[#041106] shadow-[0_6px_20px_rgba(57,255,20,0.45)]"
            >
              Copied!
              <span className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-[#39FF14]" />
            </span>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className={`tabular-mono inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-[4px] px-4 py-2.5 text-xs font-bold tracking-[0.1em] uppercase transition-all sm:w-auto ${
              copied
                ? "bg-[#39FF14] text-[#041106]"
                : "border border-[#39FF14]/50 bg-[#111D14] text-[#7CFF6B] hover:border-[#39FF14] hover:bg-[#39FF14] hover:text-[#041106] active:translate-y-[1px]"
            }`}
          >
            {copied ? (
              <>
                <svg
                  className="h-3.5 w-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 13l4 4L19 7" />
                </svg>
                Copied!
              </>
            ) : (
              <>
                <svg
                  className="h-3.5 w-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="9" y="9" width="13" height="13" rx="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </svg>
                Copy CA
              </>
            )}
          </button>
        </div>
      </div>

      {/* Verification helper links matching reference site */}
      <p className="mt-2.5 text-xs text-[#657D6B]">
        Always verify the contract before swapping:{" "}
        <a
          href={PEPEKONG.links.dexscreener}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#7CFF6B] underline decoration-[#39FF14]/40 underline-offset-2 transition-colors hover:text-[#39FF14]"
        >
          DexScreener
        </a>
        {" · "}
        <a
          href={PEPEKONG.links.solscan}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#7CFF6B] underline decoration-[#39FF14]/40 underline-offset-2 transition-colors hover:text-[#39FF14]"
        >
          Solscan
        </a>
        {" · "}
        <a
          href={PEPEKONG.links.rugcheck}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#7CFF6B] underline decoration-[#39FF14]/40 underline-offset-2 transition-colors hover:text-[#39FF14]"
        >
          RugCheck
        </a>
      </p>
    </div>
  );
}
