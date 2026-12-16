import { cookies } from "next/headers";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { NightLeapGame } from "@/components/NightLeapGame";
import { GOLD_COOKIE_NAME, verifyGoldPass } from "@/lib/gold-auth";
import { PEPEKONG } from "@/lib/pepekong";

async function GoldPlayGate() {
  const cookieStore = await cookies();
  const session = verifyGoldPass(cookieStore.get(GOLD_COOKIE_NAME)?.value);

  if (session) {
    return <NightLeapGame wallet={session.wallet} fullPage />;
  }

  return (
    <main className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#060B07] px-4 py-12 text-[#EEF7F0]">
      <div className="w-full max-w-md rounded-[4px] border border-[#FFC933]/40 border-t-2 border-t-[#FFC933] bg-[#0B130D] p-6 text-center shadow-[0_20px_60px_rgba(0,0,0,0.65)]">
        <div className="relative mx-auto mb-5 aspect-[16/10] w-full overflow-hidden rounded-[4px] border border-[#39FF14]/25">
          <Image
            src={PEPEKONG.gold.posterPath}
            alt="Night Leap — PepeKong Rooftop Rush"
            fill
            sizes="400px"
            className="object-cover brightness-75"
          />
          <div className="absolute inset-0 flex items-center justify-center bg-[#060B07]/45">
            <span className="tabular-mono rounded-[4px] border border-[#FFC933]/60 bg-[#060B07]/90 px-3 py-1.5 text-xs font-bold tracking-[0.18em] text-[#FFC933] uppercase">
              LOCKED · GOLD MEMBERS ONLY
            </span>
          </div>
        </div>

        <h1 className="text-2xl font-bold tracking-tight uppercase">
          Night Leap <span className="text-[#FFC933]">Early Access</span>
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-[#9BB3A1]">
          Connect your Solana wallet and complete your one-time{" "}
          <strong className="text-[#FFC933]">
            {PEPEKONG.gold.minSol} SOL Gold Member Pass
          </strong>{" "}
          on the homepage to unlock Night Leap permanently for your wallet.
        </p>

        <div className="mt-6 flex flex-col gap-3">
          <Link
            href="/#gold-member"
            className="inline-flex w-full items-center justify-center rounded-[4px] border border-[#FFC933] bg-[#FFC933] px-5 py-3.5 text-sm font-bold tracking-[0.08em] text-[#140E02] uppercase transition hover:bg-[#FFD866]"
          >
            ★ Become a Gold Member
          </Link>
          <Link
            href="/"
            className="btn-ghost inline-flex w-full items-center justify-center rounded-[4px] px-5 py-3 text-xs font-bold tracking-[0.08em] uppercase"
          >
            ← Back to PepeKong Home
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function PlayPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center bg-[#060B07] text-sm font-bold tracking-widest text-[#39FF14] uppercase">
          Verifying Gold Member Pass...
        </div>
      }
    >
      <GoldPlayGate />
    </Suspense>
  );
}
