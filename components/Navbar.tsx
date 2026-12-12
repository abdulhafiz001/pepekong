"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { PEPEKONG } from "@/lib/pepekong";

const NAV_LINKS = [
  { href: "#home", label: "Home" },
  { href: "#lore", label: "Lore" },
  { href: "#tokenomics", label: "Tokenomics" },
  { href: "#chart", label: "Chart" },
  { href: "#how-to-buy", label: "How to Buy" },
  { href: "#community", label: "Community" },
];

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 w-full border-b transition-colors duration-200 backdrop-blur-md ${
        scrolled
          ? "border-[#39FF14]/30 bg-[#060B07]/95"
          : "border-[#39FF14]/15 bg-[#060B07]/85"
      }`}
    >
      <nav
        aria-label="Primary navigation"
        className="shell flex h-16 items-center justify-between gap-4"
      >
        {/* Brand */}
        <a
          href="#home"
          className="group flex items-center gap-2.5 focus:outline-none"
          onClick={() => setMenuOpen(false)}
        >
          <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full border border-[#39FF14]/60 shadow-[0_0_14px_rgba(57,255,20,0.28)] transition-transform duration-200 group-hover:scale-105">
            <Image
              src="/images/logo.jpg"
              alt="PepeKong logo"
              fill
              sizes="36px"
              className="object-cover"
            />
          </span>
          <span className="text-lg font-bold tracking-[0.06em] text-[#EEF7F0] uppercase">
            PEPE<span className="text-[#39FF14]">KONG</span>
          </span>
          <span className="tabular-mono hidden rounded-[4px] border border-[#39FF14]/25 bg-[#0B130D] px-2 py-0.5 text-[10px] font-semibold tracking-[0.16em] text-[#9BB3A1] uppercase sm:inline-block">
            SOLANA
          </span>
        </a>

        {/* Desktop Links */}
        <ul className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                className="rounded-[4px] px-3 py-2 text-sm font-semibold tracking-[0.05em] text-[#9BB3A1] uppercase transition-colors hover:bg-[#111D14] hover:text-[#7CFF6B]"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        {/* Right Actions */}
        <div className="flex items-center gap-2.5">
          <a
            href={PEPEKONG.links.jupiter}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-neon inline-flex items-center justify-center rounded-[4px] px-3.5 py-2 text-xs font-bold tracking-[0.08em] uppercase sm:px-4 sm:py-2.5 sm:text-sm"
          >
            Buy $PEPEKONG
          </a>

          {/* Mobile Hamburger */}
          <button
            type="button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[4px] border border-[#39FF14]/25 bg-[#0B130D] text-[#EEF7F0] transition-colors hover:border-[#39FF14] hover:text-[#39FF14] lg:hidden"
          >
            {menuOpen ? (
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            ) : (
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              >
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            )}
          </button>
        </div>
      </nav>

      {/* Mobile Dropdown Drawer */}
      <div
        className={`overflow-hidden border-t border-[#39FF14]/20 bg-[#060B07]/98 transition-all duration-200 lg:hidden ${
          menuOpen ? "max-h-[420px] opacity-100" : "max-h-0 opacity-0 border-t-0"
        }`}
      >
        <div className="shell flex flex-col py-3">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setMenuOpen(false)}
              className="border-b border-[#39FF14]/10 py-3 text-base font-semibold tracking-[0.06em] text-[#EEF7F0] uppercase transition-colors last:border-b-0 hover:text-[#39FF14]"
            >
              {link.label}
            </a>
          ))}
          <div className="mt-3 flex gap-2 pb-2">
            <a
              href={PEPEKONG.links.telegram}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ghost flex-1 rounded-[4px] py-2.5 text-center text-xs font-bold tracking-[0.08em] uppercase"
            >
              Telegram
            </a>
            <a
              href={PEPEKONG.links.twitter}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ghost flex-1 rounded-[4px] py-2.5 text-center text-xs font-bold tracking-[0.08em] uppercase"
            >
              X / Twitter
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}
