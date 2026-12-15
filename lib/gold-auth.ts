import crypto from "crypto";
import { PEPEKONG } from "./pepekong";

export const GOLD_COOKIE_NAME = "pepekong_gold_pass";
const GOLD_PASS_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
const WSOL_MINT = "So11111111111111111111111111111111111111112";
const BASE58_ALPHABET =
  "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

// ASN.1 SPKI DER header for a 32-byte raw Ed25519 public key
const ED25519_SPKI_PREFIX = Buffer.from("302a300506032b6570032100", "hex");

export interface GoldPassPayload {
  wallet: string;
  tier: "gold";
  method: "holdings" | "tx";
  tokenBalance: number;
  solValue: number;
  verifiedAt: number;
  exp: number;
}

export interface GoldEligibilityResult {
  wallet: string;
  eligible: boolean;
  method: "holdings" | "tx" | null;
  tokenBalance: number;
  priceNative: number;
  priceUsd: number;
  solValue: number;
  usdValue: number;
  minSolRequired: number;
  effectiveMinSol: number;
  solRemaining: number;
  tokensRequiredForMinSol: number | null;
  progressPct: number;
  txVerifiedSolSpent?: number;
  rpcWarning?: string;
}

function getSessionSecret(): string {
  return (
    process.env.GOLD_SESSION_SECRET ||
    process.env.VERCEL_PROJECT_ID ||
    `pepekong-gold-${PEPEKONG.ca}`
  );
}

function getRpcEndpoints(): string[] {
  const endpoints: string[] = [];
  if (process.env.SOLANA_RPC_URL) {
    endpoints.push(process.env.SOLANA_RPC_URL.trim());
  }
  endpoints.push(
    "https://api.mainnet-beta.solana.com",
    "https://solana-rpc.publicnode.com"
  );
  return endpoints;
}

export function decodeBase58(input: string): Buffer | null {
  if (!input || typeof input !== "string") return null;
  let leadingZeros = 0;
  while (leadingZeros < input.length && input[leadingZeros] === "1") {
    leadingZeros++;
  }

  const bytes: number[] = [];
  for (let i = leadingZeros; i < input.length; i++) {
    const charIndex = BASE58_ALPHABET.indexOf(input[i]);
    if (charIndex === -1) return null;
    let carry = charIndex;
    for (let j = 0; j < bytes.length; j++) {
      carry += bytes[j] * 58;
      bytes[j] = carry & 0xff;
      carry >>= 8;
    }
    while (carry > 0) {
      bytes.push(carry & 0xff);
      carry >>= 8;
    }
  }

  const result = Buffer.alloc(leadingZeros + bytes.length, 0);
  for (let i = 0; i < bytes.length; i++) {
    result[leadingZeros + i] = bytes[bytes.length - 1 - i];
  }
  return result;
}

export function isValidSolanaAddress(address: string): boolean {
  const decoded = decodeBase58(address);
  return decoded !== null && decoded.length === 32;
}

export function verifySolanaSignature(
  walletBase58: string,
  message: string,
  signatureBase64: string
): boolean {
  try {
    const pubkeyBytes = decodeBase58(walletBase58);
    if (!pubkeyBytes || pubkeyBytes.length !== 32) return false;

    const sigBytes = Buffer.from(signatureBase64, "base64");
    if (sigBytes.length !== 64) return false;

    const spkiDer = Buffer.concat([ED25519_SPKI_PREFIX, pubkeyBytes]);
    const publicKey = crypto.createPublicKey({
      key: spkiDer,
      format: "der",
      type: "spki",
    });

    return crypto.verify(null, Buffer.from(message, "utf8"), publicKey, sigBytes);
  } catch {
    return false;
  }
}

export function signGoldPass(
  data: Omit<GoldPassPayload, "tier" | "verifiedAt" | "exp">
): { token: string; payload: GoldPassPayload; maxAge: number } {
  const now = Math.floor(Date.now() / 1000);
  const payload: GoldPassPayload = {
    ...data,
    tier: "gold",
    verifiedAt: now,
    exp: now + GOLD_PASS_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");

  return {
    token: `${encoded}.${sig}`,
    payload,
    maxAge: GOLD_PASS_TTL_SECONDS,
  };
}

export function verifyGoldPass(token?: string | null): GoldPassPayload | null {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;

  const expected = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (
    sigBuf.length !== expBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as GoldPassPayload;
    const now = Math.floor(Date.now() / 1000);
    if (
      parsed.tier !== "gold" ||
      !isValidSolanaAddress(parsed.wallet) ||
      typeof parsed.exp !== "number" ||
      parsed.exp < now
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

async function solanaRpcCall<T>(
  method: string,
  params: unknown[]
): Promise<{ result?: T; error?: string }> {
  let lastError = "Unable to reach Solana RPC";

  for (const endpoint of getRpcEndpoints()) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 9000);
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method,
          params,
        }),
        cache: "no-store",
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!res.ok) {
        lastError = `RPC HTTP ${res.status}`;
        continue;
      }

      const json = await res.json();
      if (json?.error) {
        lastError = json.error.message || "RPC returned an error";
        continue;
      }
      return { result: json.result as T };
    } catch (err) {
      lastError = err instanceof Error ? err.message : "RPC network timeout";
    }
  }

  return { error: lastError };
}

async function fetchPepekongPrice(): Promise<{
  priceNative: number;
  priceUsd: number;
}> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(
      `https://api.dexscreener.com/latest/dex/tokens/${PEPEKONG.ca}`,
      { cache: "no-store", signal: controller.signal }
    );
    clearTimeout(timeout);
    if (!res.ok) return { priceNative: 0, priceUsd: 0 };

    const data = await res.json();
    const pairs = Array.isArray(data?.pairs) ? data.pairs : [];
    if (pairs.length === 0) return { priceNative: 0, priceUsd: 0 };

    const best = pairs.sort(
      (
        a: { liquidity?: { usd?: number } },
        b: { liquidity?: { usd?: number } }
      ) => (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0)
    )[0];

    const priceNative = Number(best?.priceNative ?? 0);
    const priceUsd = Number(best?.priceUsd ?? 0);
    return {
      priceNative: Number.isFinite(priceNative) ? priceNative : 0,
      priceUsd: Number.isFinite(priceUsd) ? priceUsd : 0,
    };
  } catch {
    return { priceNative: 0, priceUsd: 0 };
  }
}

interface ParsedTokenAccountItem {
  account?: {
    data?: {
      parsed?: {
        info?: {
          tokenAmount?: {
            uiAmount?: number;
            uiAmountString?: string;
          };
        };
      };
    };
  };
}

async function fetchPepekongTokenBalance(
  wallet: string
): Promise<{ balance: number; rpcWarning?: string }> {
  const { result, error } = await solanaRpcCall<{
    value?: ParsedTokenAccountItem[];
  }>("getTokenAccountsByOwner", [
    wallet,
    { mint: PEPEKONG.ca },
    { encoding: "jsonParsed", commitment: "confirmed" },
  ]);

  if (error || !result) {
    return { balance: 0, rpcWarning: error };
  }

  const items = Array.isArray(result.value) ? result.value : [];
  let total = 0;
  for (const item of items) {
    const amount = item.account?.data?.parsed?.info?.tokenAmount;
    const numeric =
      typeof amount?.uiAmount === "number"
        ? amount.uiAmount
        : Number(amount?.uiAmountString ?? 0);
    if (Number.isFinite(numeric) && numeric > 0) {
      total += numeric;
    }
  }
  return { balance: total };
}

interface RpcTransactionResult {
  meta?: {
    err: unknown;
    preBalances?: number[];
    postBalances?: number[];
    preTokenBalances?: Array<{
      mint?: string;
      owner?: string;
      uiTokenAmount?: { uiAmount?: number; uiAmountString?: string };
    }>;
    postTokenBalances?: Array<{
      mint?: string;
      owner?: string;
      uiTokenAmount?: { uiAmount?: number; uiAmountString?: string };
    }>;
  };
  transaction?: {
    message?: {
      accountKeys?: Array<string | { pubkey?: string }>;
    };
  };
}

async function inspectPurchaseTx(
  txSignature: string,
  wallet: string
): Promise<{ boughtPepekong: boolean; solSpent: number }> {
  const { result } = await solanaRpcCall<RpcTransactionResult | null>(
    "getTransaction",
    [
      txSignature.trim(),
      {
        encoding: "jsonParsed",
        commitment: "confirmed",
        maxSupportedTransactionVersion: 0,
      },
    ]
  );

  if (!result?.meta || result.meta.err) {
    return { boughtPepekong: false, solSpent: 0 };
  }

  // Verify the wallet received net positive $PEPEKONG tokens in this tx
  const prePepe = (result.meta.preTokenBalances ?? [])
    .filter((b) => b.mint === PEPEKONG.ca && b.owner === wallet)
    .reduce(
      (sum, b) =>
        sum +
        Number(b.uiTokenAmount?.uiAmount ?? b.uiTokenAmount?.uiAmountString ?? 0),
      0
    );
  const postPepe = (result.meta.postTokenBalances ?? [])
    .filter((b) => b.mint === PEPEKONG.ca && b.owner === wallet)
    .reduce(
      (sum, b) =>
        sum +
        Number(b.uiTokenAmount?.uiAmount ?? b.uiTokenAmount?.uiAmountString ?? 0),
      0
    );

  const netPepeReceived = postPepe - prePepe;
  if (netPepeReceived <= 0) {
    return { boughtPepekong: false, solSpent: 0 };
  }

  // Measure native SOL spent by wallet
  const keys = (result.transaction?.message?.accountKeys ?? []).map((k) =>
    typeof k === "string" ? k : k.pubkey ?? ""
  );
  const walletIdx = keys.indexOf(wallet);
  let nativeSolSpent = 0;
  if (
    walletIdx >= 0 &&
    result.meta.preBalances &&
    result.meta.postBalances &&
    result.meta.preBalances[walletIdx] !== undefined &&
    result.meta.postBalances[walletIdx] !== undefined
  ) {
    const lamportsDiff =
      result.meta.preBalances[walletIdx] - result.meta.postBalances[walletIdx];
    if (lamportsDiff > 0) {
      nativeSolSpent = lamportsDiff / 1_000_000_000;
    }
  }

  // Also check Wrapped SOL (WSOL) spent by wallet
  const preWsol = (result.meta.preTokenBalances ?? [])
    .filter((b) => b.mint === WSOL_MINT && b.owner === wallet)
    .reduce(
      (sum, b) =>
        sum +
        Number(b.uiTokenAmount?.uiAmount ?? b.uiTokenAmount?.uiAmountString ?? 0),
      0
    );
  const postWsol = (result.meta.postTokenBalances ?? [])
    .filter((b) => b.mint === WSOL_MINT && b.owner === wallet)
    .reduce(
      (sum, b) =>
        sum +
        Number(b.uiTokenAmount?.uiAmount ?? b.uiTokenAmount?.uiAmountString ?? 0),
      0
    );
  const wsolSpent = Math.max(0, preWsol - postWsol);

  return {
    boughtPepekong: true,
    solSpent: Math.max(nativeSolSpent, wsolSpent),
  };
}

export async function checkWalletGoldEligibility(
  wallet: string,
  txSignature?: string
): Promise<GoldEligibilityResult> {
  const minSolRequired = Number(
    process.env.GOLD_MIN_SOL ?? PEPEKONG.gold.minSol
  );
  const effectiveMinSol = Number(
    (minSolRequired * (1 - 0.02)).toFixed(4) // 2% swap fee / slippage tolerance
  );

  const [{ balance: tokenBalance, rpcWarning }, { priceNative, priceUsd }] =
    await Promise.all([
      fetchPepekongTokenBalance(wallet),
      fetchPepekongPrice(),
    ]);

  const solValue = priceNative > 0 ? tokenBalance * priceNative : 0;
  const usdValue = priceUsd > 0 ? tokenBalance * priceUsd : 0;
  const tokensRequiredForMinSol =
    priceNative > 0 ? Math.ceil(minSolRequired / priceNative) : null;

  if (solValue >= effectiveMinSol) {
    return {
      wallet,
      eligible: true,
      method: "holdings",
      tokenBalance,
      priceNative,
      priceUsd,
      solValue,
      usdValue,
      minSolRequired,
      effectiveMinSol,
      solRemaining: 0,
      tokensRequiredForMinSol,
      progressPct: 100,
      rpcWarning,
    };
  }

  // If user supplied a confirmed Solana purchase tx signature, verify it on-chain
  if (txSignature && txSignature.trim().length >= 64) {
    const txCheck = await inspectPurchaseTx(txSignature, wallet);
    if (txCheck.boughtPepekong && txCheck.solSpent >= effectiveMinSol) {
      return {
        wallet,
        eligible: true,
        method: "tx",
        tokenBalance,
        priceNative,
        priceUsd,
        solValue: Math.max(solValue, txCheck.solSpent),
        usdValue,
        minSolRequired,
        effectiveMinSol,
        solRemaining: 0,
        tokensRequiredForMinSol,
        progressPct: 100,
        txVerifiedSolSpent: txCheck.solSpent,
        rpcWarning,
      };
    }
  }

  const solRemaining = Math.max(0, minSolRequired - solValue);
  const progressPct = Math.min(
    99,
    Math.max(0, Math.round((solValue / minSolRequired) * 100))
  );

  return {
    wallet,
    eligible: false,
    method: null,
    tokenBalance,
    priceNative,
    priceUsd,
    solValue,
    usdValue,
    minSolRequired,
    effectiveMinSol,
    solRemaining,
    tokensRequiredForMinSol,
    progressPct,
    rpcWarning,
  };
}
