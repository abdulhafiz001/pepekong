import { NextResponse } from "next/server";
import {
  broadcastSignedTransaction,
  getGoldPriceSol,
  getGoldTreasuryWallet,
  getLatestBlockhashFromServer,
  getWalletSolBalance,
  isValidSolanaAddress,
} from "@/lib/gold-auth";

const LAMPORTS_PER_SOL = 1_000_000_000;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const wallet = searchParams.get("wallet")?.trim() ?? "";

  if (!isValidSolanaAddress(wallet)) {
    return NextResponse.json(
      { error: "Please connect a valid Solana wallet address." },
      { status: 400 }
    );
  }

  const treasuryWallet = getGoldTreasuryWallet();
  const priceSol = getGoldPriceSol();
  const lamports = Math.round(priceSol * LAMPORTS_PER_SOL);

  const [bh, bal] = await Promise.all([
    getLatestBlockhashFromServer(),
    getWalletSolBalance(wallet),
  ]);

  if (!bh.blockhash) {
    return NextResponse.json(
      {
        error:
          bh.error ||
          "Solana RPC is temporarily busy. Please try again in a few seconds.",
      },
      { status: 503 }
    );
  }

  return NextResponse.json(
    {
      wallet,
      treasuryWallet,
      priceSol,
      lamports,
      walletSolBalance: bal.solBalance,
      blockhash: bh.blockhash,
      lastValidBlockHeight: bh.lastValidBlockHeight,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: Request) {
  let body: { signedTransactionBase64?: string };
  try {
    body = (await request.json()) as { signedTransactionBase64?: string };
  } catch {
    return NextResponse.json(
      { error: "Invalid signed transaction payload." },
      { status: 400 }
    );
  }

  const signedTx = body.signedTransactionBase64?.trim();
  if (!signedTx) {
    return NextResponse.json(
      { error: "Missing signed transaction." },
      { status: 400 }
    );
  }

  const broadcast = await broadcastSignedTransaction(signedTx);
  if (!broadcast.signature) {
    return NextResponse.json(
      { error: broadcast.error || "Could not submit transaction to Solana." },
      { status: 502 }
    );
  }

  return NextResponse.json(
    { signature: broadcast.signature },
    { headers: { "Cache-Control": "no-store" } }
  );
}
