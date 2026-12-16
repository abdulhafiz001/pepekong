import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  getGoldPriceSol,
  getGoldTreasuryWallet,
  getWalletSolBalance,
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

  let walletSolBalance: number | null = null;
  if (walletParam && isValidSolanaAddress(walletParam)) {
    const bal = await getWalletSolBalance(walletParam);
    walletSolBalance = bal.solBalance;
  }

  return NextResponse.json(
    {
      authenticated: Boolean(session),
      session: session
        ? {
            wallet: session.wallet,
            tier: session.tier,
            txSignature: session.txSignature,
            solPaid: session.solPaid,
            verifiedAt: session.verifiedAt,
          }
        : null,
      walletSolBalance,
      config: {
        treasuryWallet: getGoldTreasuryWallet(),
        priceSol: getGoldPriceSol(),
      },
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
