import type { Transaction } from "@solana/web3.js";

export interface SolanaWalletProvider {
  isPhantom?: boolean;
  isSolflare?: boolean;
  isBackpack?: boolean;
  publicKey?: { toBase58: () => string; toString: () => string } | null;
  isConnected?: boolean;
  connect: (opts?: {
    onlyIfTrusted?: boolean;
  }) => Promise<{ publicKey?: { toBase58?: () => string; toString: () => string } } | void>;
  disconnect?: () => Promise<void>;
  signMessage?: (
    message: Uint8Array,
    display?: string
  ) => Promise<{ signature: Uint8Array } | Uint8Array>;
  signAndSendTransaction?: (
    transaction: Transaction,
    options?: { skipPreflight?: boolean; preflightCommitment?: string }
  ) => Promise<{ signature: string } | string>;
  signTransaction?: (transaction: Transaction) => Promise<Transaction>;
}

export type WalletKind = "phantom" | "solflare" | "backpack" | "injected";

export interface DetectedWallet {
  id: WalletKind;
  name: string;
  provider: SolanaWalletProvider;
}

declare global {
  interface Window {
    phantom?: { solana?: SolanaWalletProvider };
    solflare?: SolanaWalletProvider;
    backpack?: { solana?: SolanaWalletProvider };
    solana?: SolanaWalletProvider;
  }
}

export function detectSolanaWallets(): DetectedWallet[] {
  if (typeof window === "undefined") return [];
  const list: DetectedWallet[] = [];

  if (window.phantom?.solana?.isPhantom) {
    list.push({
      id: "phantom",
      name: "Phantom",
      provider: window.phantom.solana,
    });
  } else if (window.solana?.isPhantom) {
    list.push({
      id: "phantom",
      name: "Phantom",
      provider: window.solana,
    });
  }

  if (window.solflare?.isSolflare) {
    list.push({
      id: "solflare",
      name: "Solflare",
      provider: window.solflare,
    });
  }

  if (window.backpack?.solana) {
    list.push({
      id: "backpack",
      name: "Backpack",
      provider: window.backpack.solana,
    });
  }

  if (list.length === 0 && window.solana) {
    list.push({
      id: "injected",
      name: "Solana Wallet",
      provider: window.solana,
    });
  }

  return list;
}

export function extractPublicKey(
  provider: SolanaWalletProvider,
  connectRes?: { publicKey?: { toBase58?: () => string; toString: () => string } } | void
): string | null {
  const pk = connectRes?.publicKey ?? provider.publicKey;
  if (!pk) return null;
  if (typeof pk.toBase58 === "function") return pk.toBase58();
  if (typeof pk.toString === "function") return pk.toString();
  return null;
}

export function uint8ToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function buildGoldVerifyMessage(wallet: string): string {
  const timestamp = new Date().toISOString();
  return [
    "PepeKong Gold Member Verification",
    "Action: Verify Ownership & Unlock Night Leap",
    `Wallet: ${wallet}`,
    `Timestamp: ${timestamp}`,
    "Network: Solana Mainnet (Zero Gas / Read-Only Proof)",
  ].join("\n");
}

export function shortenAddress(address: string): string {
  if (!address || address.length < 10) return address;
  return `${address.slice(0, 4)}...${address.slice(-4)}`;
}

export function getMobileDeepLinks(): { phantom: string; solflare: string } {
  const currentUrl =
    typeof window !== "undefined"
      ? window.location.href
      : "https://pepekong-peach.vercel.app/#gold-member";
  const ref =
    typeof window !== "undefined"
      ? window.location.origin
      : "https://pepekong-peach.vercel.app";

  return {
    phantom: `https://phantom.app/ul/browse/${encodeURIComponent(
      currentUrl
    )}?ref=${encodeURIComponent(ref)}`,
    solflare: `https://solflare.com/ul/v1/browse/${encodeURIComponent(
      currentUrl
    )}?ref=${encodeURIComponent(ref)}`,
  };
}
