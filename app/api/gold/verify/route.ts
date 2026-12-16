import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  findExistingGoldPaymentOnChain,
  GOLD_COOKIE_NAME,
  isValidSolanaAddress,
  signGoldPass,
  verifyDirectSolTransferTx,
  verifyGoldPass,
  verifySolanaSignature,
} from "@/lib/gold-auth";

interface VerifyRequestBody {
  wallet?: string;
  mode?: "payment" | "restore";
  txSignature?: string;
  message?: string;
  signature?: string;
}

function isFreshTimestamp(message: string): boolean {
  const match = message.match(/Timestamp:\s*(\S+)/);
  if (!match) return false;
  const ts = Date.parse(match[1]);
  if (Number.isNaN(ts)) return false;
  return Math.abs(Date.now() - ts) <= 10 * 60 * 1000; // 10 minutes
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

  const mode = body.mode ?? (body.txSignature ? "payment" : "restore");
  const txSignature = body.txSignature?.trim();

  const cookieStore = await cookies();
  const existingSession = verifyGoldPass(
    cookieStore.get(GOLD_COOKIE_NAME)?.value
  );
  const hasMatchingSession = existingSession?.wallet === wallet;

  // Validate optional/required wallet ownership signature
  let hasValidWalletSignature = hasMatchingSession;
  if (!hasValidWalletSignature && body.message && body.signature) {
    if (
      body.message.includes(`Wallet: ${wallet}`) &&
      isFreshTimestamp(body.message) &&
      verifySolanaSignature(wallet, body.message, body.signature)
    ) {
      hasValidWalletSignature = true;
    } else {
      return NextResponse.json(
        {
          unlocked: false,
          error:
            "Wallet signature could not be verified or expired. Please approve the prompt again.",
        },
        { status: 401 }
      );
    }
  }

  let verification;

  if (mode === "payment" && txSignature) {
    // Fresh direct payment flow: wait for confirmation on Solana and verify sender -> treasury >= 3 SOL.
    // If no separate signMessage proof was attached, enforce that the tx was confirmed recently (last 15 min).
    verification = await verifyDirectSolTransferTx(txSignature, wallet, {
      waitForConfirmation: true,
      requireRecentSeconds: hasValidWalletSignature ? undefined : 15 * 60,
    });
  } else {
    // Returning player / manual transfer restore flow: always require wallet ownership proof
    if (!hasValidWalletSignature) {
      return NextResponse.json(
        {
          unlocked: false,
          error:
            "Please approve the free wallet signature to prove wallet ownership and restore Gold Member access.",
        },
        { status: 401 }
      );
    }

    verification = txSignature
      ? await verifyDirectSolTransferTx(txSignature, wallet, {
          waitForConfirmation: false,
        })
      : await findExistingGoldPaymentOnChain(wallet);
  }

  if (!verification.verified || !verification.txSignature) {
    return NextResponse.json(
      {
        unlocked: false,
        ...verification,
        reason:
          verification.reason ||
          "Could not confirm a 3 SOL Gold Member payment for this wallet yet.",
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  }

  const { token, payload, maxAge } = signGoldPass({
    wallet,
    txSignature: verification.txSignature,
    solPaid: verification.solPaid,
  });

  const res = NextResponse.json(
    {
      unlocked: true,
      ...verification,
      session: {
        wallet: payload.wallet,
        tier: payload.tier,
        txSignature: payload.txSignature,
        solPaid: payload.solPaid,
        verifiedAt: payload.verifiedAt,
      },
    },
    { headers: { "Cache-Control": "no-store" } }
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
