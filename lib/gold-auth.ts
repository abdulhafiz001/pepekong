import crypto from "crypto";
import { PEPEKONG } from "./pepekong";

export const GOLD_COOKIE_NAME = "pepekong_gold_pass";
const GOLD_PASS_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
const LAMPORTS_PER_SOL = 1_000_000_000;
const BASE58_ALPHABET =
  "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

// ASN.1 SPKI DER header for a 32-byte raw Ed25519 public key
const ED25519_SPKI_PREFIX = Buffer.from("302a300506032b6570032100", "hex");

export interface GoldPassPayload {
  wallet: string;
  tier: "gold";
  txSignature: string;
  solPaid: number;
  verifiedAt: number;
  exp: number;
}

export interface DirectPaymentVerification {
  verified: boolean;
  wallet: string;
  treasuryWallet: string;
  priceSol: number;
  solPaid: number;
  txSignature?: string;
  blockTime?: number | null;
  reason?: string;
  rpcWarning?: string;
}

export function getGoldTreasuryWallet(): string {
  return (
    process.env.GOLD_TREASURY_WALLET?.trim() || PEPEKONG.gold.treasuryWallet
  );
}

export function getGoldPriceSol(): number {
  const val = Number(process.env.GOLD_MIN_SOL ?? PEPEKONG.gold.minSol);
  return Number.isFinite(val) && val > 0 ? val : PEPEKONG.gold.minSol;
}

function getSessionSecret(): string {
  return (
    process.env.GOLD_SESSION_SECRET ||
    process.env.VERCEL_PROJECT_ID ||
    `pepekong-gold-${getGoldTreasuryWallet()}`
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

    return crypto.verify(
      null,
      Buffer.from(message, "utf8"),
      publicKey,
      sigBytes
    );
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

export async function solanaRpcCall<T>(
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

export async function getWalletSolBalance(
  wallet: string
): Promise<{ solBalance: number | null; rpcWarning?: string }> {
  const { result, error } = await solanaRpcCall<{ value?: number }>(
    "getBalance",
    [wallet, { commitment: "confirmed" }]
  );
  if (error || typeof result?.value !== "number") {
    return { solBalance: null, rpcWarning: error };
  }
  return { solBalance: result.value / LAMPORTS_PER_SOL };
}

export async function getLatestBlockhashFromServer(): Promise<{
  blockhash?: string;
  lastValidBlockHeight?: number;
  error?: string;
}> {
  const { result, error } = await solanaRpcCall<{
    value?: { blockhash?: string; lastValidBlockHeight?: number };
  }>("getLatestBlockhash", [{ commitment: "confirmed" }]);

  if (error || !result?.value?.blockhash) {
    return { error: error || "Could not fetch recent Solana blockhash." };
  }
  return {
    blockhash: result.value.blockhash,
    lastValidBlockHeight: result.value.lastValidBlockHeight,
  };
}

export async function broadcastSignedTransaction(
  signedTxBase64: string
): Promise<{ signature?: string; error?: string }> {
  const { result, error } = await solanaRpcCall<string>("sendTransaction", [
    signedTxBase64,
    {
      encoding: "base64",
      skipPreflight: false,
      preflightCommitment: "confirmed",
      maxRetries: 3,
    },
  ]);

  if (error || !result) {
    return { error: error || "Failed to broadcast Solana transaction." };
  }
  return { signature: result };
}

interface ParsedInstruction {
  program?: string;
  parsed?: {
    type?: string;
    info?: {
      source?: string;
      destination?: string;
      lamports?: number;
    };
  };
}

interface RpcTransactionResult {
  blockTime?: number | null;
  meta?: {
    err: unknown;
    preBalances?: number[];
    postBalances?: number[];
    innerInstructions?: Array<{
      instructions?: ParsedInstruction[];
    }>;
  };
  transaction?: {
    message?: {
      accountKeys?: Array<string | { pubkey?: string; signer?: boolean }>;
      instructions?: ParsedInstruction[];
    };
  };
}

function extractDirectTransferSol(
  tx: RpcTransactionResult,
  senderWallet: string,
  treasuryWallet: string
): number {
  if (!tx.meta || tx.meta.err) return 0;

  // 1. Inspect parsed SystemProgram.transfer instructions (top-level + inner)
  const topIxs = tx.transaction?.message?.instructions ?? [];
  const innerIxs = (tx.meta.innerInstructions ?? []).flatMap(
    (group) => group.instructions ?? []
  );
  const allIxs = [...topIxs, ...innerIxs];

  let ixLamports = 0;
  for (const ix of allIxs) {
    if (
      ix.program === "system" &&
      (ix.parsed?.type === "transfer" ||
        ix.parsed?.type === "transferWithSeed") &&
      ix.parsed.info?.source === senderWallet &&
      ix.parsed.info?.destination === treasuryWallet &&
      typeof ix.parsed.info.lamports === "number"
    ) {
      ixLamports += ix.parsed.info.lamports;
    }
  }

  // 2. Also cross-check account balance deltas for sender (must be signer) & treasury
  const keys = tx.transaction?.message?.accountKeys ?? [];
  const pubkeys = keys.map((k) => (typeof k === "string" ? k : k.pubkey ?? ""));
  const senderIdx = pubkeys.indexOf(senderWallet);
  const treasuryIdx = pubkeys.indexOf(treasuryWallet);

  let deltaLamports = 0;
  if (
    senderIdx >= 0 &&
    treasuryIdx >= 0 &&
    tx.meta.preBalances &&
    tx.meta.postBalances
  ) {
    const senderObj = keys[senderIdx];
    const senderWasSigner =
      typeof senderObj === "string" ? senderIdx === 0 : Boolean(senderObj.signer);

    if (senderWasSigner) {
      const treasuryGain =
        (tx.meta.postBalances[treasuryIdx] ?? 0) -
        (tx.meta.preBalances[treasuryIdx] ?? 0);
      const senderLoss =
        (tx.meta.preBalances[senderIdx] ?? 0) -
        (tx.meta.postBalances[senderIdx] ?? 0);
      if (treasuryGain > 0 && senderLoss >= treasuryGain) {
        deltaLamports = treasuryGain;
      }
    }
  }

  return Math.max(ixLamports, deltaLamports) / LAMPORTS_PER_SOL;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function verifyDirectSolTransferTx(
  txSignature: string,
  expectedSenderWallet: string,
  options?: { waitForConfirmation?: boolean; requireRecentSeconds?: number }
): Promise<DirectPaymentVerification> {
  const treasuryWallet = getGoldTreasuryWallet();
  const priceSol = getGoldPriceSol();
  const minAcceptedSol = priceSol - 0.0005; // tiny float tolerance
  const cleanSig = txSignature.trim();

  if (cleanSig.length < 64) {
    return {
      verified: false,
      wallet: expectedSenderWallet,
      treasuryWallet,
      priceSol,
      solPaid: 0,
      reason: "Invalid Solana transaction signature.",
    };
  }

  const maxAttempts = options?.waitForConfirmation ? 9 : 1;
  let tx: RpcTransactionResult | null = null;
  let lastRpcError: string | undefined;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const { result, error } = await solanaRpcCall<RpcTransactionResult | null>(
      "getTransaction",
      [
        cleanSig,
        {
          encoding: "jsonParsed",
          commitment: "confirmed",
          maxSupportedTransactionVersion: 0,
        },
      ]
    );
    if (error) {
      lastRpcError = error;
    }
    if (result) {
      tx = result;
      break;
    }
    if (attempt < maxAttempts - 1) {
      await sleep(2000);
    }
  }

  if (!tx) {
    return {
      verified: false,
      wallet: expectedSenderWallet,
      treasuryWallet,
      priceSol,
      solPaid: 0,
      txSignature: cleanSig,
      rpcWarning: lastRpcError,
      reason:
        "Transaction is not confirmed on Solana yet. Wait a few seconds and click Verify again.",
    };
  }

  if (tx.meta?.err) {
    return {
      verified: false,
      wallet: expectedSenderWallet,
      treasuryWallet,
      priceSol,
      solPaid: 0,
      txSignature: cleanSig,
      reason: "That Solana transaction failed on-chain.",
    };
  }

  if (
    options?.requireRecentSeconds &&
    typeof tx.blockTime === "number" &&
    Math.abs(Math.floor(Date.now() / 1000) - tx.blockTime) >
      options.requireRecentSeconds
  ) {
    return {
      verified: false,
      wallet: expectedSenderWallet,
      treasuryWallet,
      priceSol,
      solPaid: 0,
      txSignature: cleanSig,
      blockTime: tx.blockTime,
      reason:
        "Please click 'Already Paid? Restore Access' and sign the free wallet ownership check to restore an older payment.",
    };
  }

  const solPaid = extractDirectTransferSol(
    tx,
    expectedSenderWallet,
    treasuryWallet
  );

  if (solPaid < minAcceptedSol) {
    return {
      verified: false,
      wallet: expectedSenderWallet,
      treasuryWallet,
      priceSol,
      solPaid,
      txSignature: cleanSig,
      blockTime: tx.blockTime,
      reason:
        solPaid > 0
          ? `That transaction only sent ${solPaid.toFixed(
              3
            )} SOL to the Gold Member treasury (${priceSol} SOL required).`
          : `No ${priceSol} SOL transfer from your wallet to the official PepeKong Gold wallet was found in that transaction.`,
    };
  }

  return {
    verified: true,
    wallet: expectedSenderWallet,
    treasuryWallet,
    priceSol,
    solPaid,
    txSignature: cleanSig,
    blockTime: tx.blockTime,
  };
}

/**
 * Scans the user's recent confirmed Solana transactions to automatically find
 * a previous 3 SOL payment to the developer's treasury wallet (returning players / new device).
 */
export async function findExistingGoldPaymentOnChain(
  senderWallet: string
): Promise<DirectPaymentVerification> {
  const treasuryWallet = getGoldTreasuryWallet();
  const priceSol = getGoldPriceSol();
  const minAcceptedSol = priceSol - 0.0005;

  const { result: sigList, error } = await solanaRpcCall<
    Array<{ signature: string; err: unknown; blockTime?: number | null }>
  >("getSignaturesForAddress", [
    senderWallet,
    { limit: 25, commitment: "confirmed" },
  ]);

  if (error || !Array.isArray(sigList)) {
    return {
      verified: false,
      wallet: senderWallet,
      treasuryWallet,
      priceSol,
      solPaid: 0,
      rpcWarning: error,
      reason:
        "Solana RPC is temporarily busy. Please try again or paste your payment TX signature.",
    };
  }

  const confirmedSigs = sigList.filter((item) => !item.err).slice(0, 20);

  // Check in small batches of 5 to stay fast and friendly to public RPCs
  for (let i = 0; i < confirmedSigs.length; i += 5) {
    const batch = confirmedSigs.slice(i, i + 5);
    const results = await Promise.all(
      batch.map((item) =>
        solanaRpcCall<RpcTransactionResult | null>("getTransaction", [
          item.signature,
          {
            encoding: "jsonParsed",
            commitment: "confirmed",
            maxSupportedTransactionVersion: 0,
          },
        ]).then((res) => ({ sig: item.signature, tx: res.result }))
      )
    );

    for (const { sig, tx } of results) {
      if (!tx) continue;
      const solPaid = extractDirectTransferSol(tx, senderWallet, treasuryWallet);
      if (solPaid >= minAcceptedSol) {
        return {
          verified: true,
          wallet: senderWallet,
          treasuryWallet,
          priceSol,
          solPaid,
          txSignature: sig,
          blockTime: tx.blockTime,
        };
      }
    }
  }

  return {
    verified: false,
    wallet: senderWallet,
    treasuryWallet,
    priceSol,
    solPaid: 0,
    reason: `No confirmed ${priceSol} SOL payment to the Gold Member wallet was found in your last 20 transactions. If you paid earlier, paste your TX signature below.`,
  };
}
