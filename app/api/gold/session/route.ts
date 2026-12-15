import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  checkWalletGoldEligibility,
  GOLD_COOKIE_NAME,
  isValidSolanaAddress,
  verifyGoldPass,
} from "@/lib/gold-auth";

export async function GET(request: Request) {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(GOLD_COOKIE_NAME)?.value;
  const session = verifyGoldPass(rawToken);

  const { searchParams } = new URL(request.url);
  const walletParam = searchParams.get("wallet")?.trim();

  // If a wallet query param is supplied, return its live on-chain $PEPEKONG preview too
  let livePreview = null;
  if (walletParam && isValidSolanaAddress(walletParam)) {
    livePreview = await checkWalletGoldEligibility(walletParam);
  }

  return NextResponse.json(
    {
      authenticated: Boolean(session),
      session: session
        ? {
            wallet: session.wallet,
            tier: session.tier,
            method: session.method,
            tokenBalance: session.tokenBalance,
            solValue: session.solValue,
            verifiedAt: session.verifiedAt,
          }
        : null,
      livePreview,
    },
    {
      headers: { "Cache-Control": "no-store" },
    }
  );
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(GOLD_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
