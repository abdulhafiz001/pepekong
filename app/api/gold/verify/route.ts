import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  checkWalletGoldEligibility,
  GOLD_COOKIE_NAME,
  isValidSolanaAddress,
  signGoldPass,
  verifyGoldPass,
  verifySolanaSignature,
} from "@/lib/gold-auth";

interface VerifyRequestBody {
  wallet?: string;
  message?: string;
  signature?: string;
  txSignature?: string;
}

function isFreshTimestamp(message: string): boolean {
  const match = message.match(/Timestamp:\s*(\S+)/);
  if (!match) return false;
  const ts = Date.parse(match[1]);
  if (Number.isNaN(ts)) return false;
  const driftMs = Math.abs(Date.now() - ts);
  return driftMs <= 10 * 60 * 1000; // 10 minutes
}

export async function POST(request: Request) {
  let body: VerifyRequestBody;
  try {
    body = (await request.json()) as VerifyRequestBody;
  } catch {
    return NextResponse.json(
      { unlocked: false, error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const wallet = body.wallet?.trim() ?? "";
  if (!isValidSolanaAddress(wallet)) {
    return NextResponse.json(
      { unlocked: false, error: "Please connect a valid Solana wallet address." },
      { status: 400 }
    );
  }

  // Check if wallet already holds a valid session cookie; otherwise verify Ed25519 signature
  const cookieStore = await cookies();
  const existingSession = verifyGoldPass(
    cookieStore.get(GOLD_COOKIE_NAME)?.value
  );
  const hasExistingMatchingSession = existingSession?.wallet === wallet;

  if (!hasExistingMatchingSession) {
    const message = body.message ?? "";
    const signature = body.signature ?? "";

    if (!message || !signature) {
      return NextResponse.json(
        {
          unlocked: false,
          error:
            "Wallet signature required to prove ownership before unlocking Gold Member access.",
        },
        { status: 401 }
      );
    }

    if (!message.includes(`Wallet: ${wallet}`) || !isFreshTimestamp(message)) {
      return NextResponse.json(
        {
          unlocked: false,
          error:
            "Verification message expired or mismatched. Please sign again.",
        },
        { status: 401 }
      );
    }

    const validSig = verifySolanaSignature(wallet, message, signature);
    if (!validSig) {
      return NextResponse.json(
        {
          unlocked: false,
          error: "Invalid wallet signature. Please approve the prompt in your wallet.",
        },
        { status: 401 }
      );
    }
  }

  // Verify 3 SOL worth of $PEPEKONG on-chain (live balance OR confirmed buy transaction)
  const check = await checkWalletGoldEligibility(wallet, body.txSignature);

  if (!check.eligible) {
    const message = check.rpcWarning
      ? "Solana RPC is temporarily busy. Please try verifying again in a few seconds."
      : `Your wallet currently holds ${check.solValue.toFixed(
          2
        )} SOL worth of $PEPEKONG. Buy at least ${check.solRemaining.toFixed(
          2
        )} more SOL of $PEPEKONG to unlock Gold Member access.`;

    return NextResponse.json(
      {
        unlocked: false,
        ...check,
        reason: message,
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
  }

  const { token, payload, maxAge } = signGoldPass({
    wallet,
    method: check.method ?? "holdings",
    tokenBalance: check.tokenBalance,
    solValue: check.solValue,
  });

  const res = NextResponse.json(
    {
      unlocked: true,
      ...check,
      session: {
        wallet: payload.wallet,
        tier: payload.tier,
        method: payload.method,
        tokenBalance: payload.tokenBalance,
        solValue: payload.solValue,
        verifiedAt: payload.verifiedAt,
      },
    },
    {
      headers: { "Cache-Control": "no-store" },
    }
  );

  res.cookies.set(GOLD_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  });

  return res;
}
