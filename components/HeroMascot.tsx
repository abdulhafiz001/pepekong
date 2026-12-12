import Image from "next/image";

export function HeroMascot() {
  return (
    <div className="relative mx-auto flex w-full max-w-[390px] items-center justify-center py-4 lg:max-w-[440px]">
      {/* Soft radial neon aura behind emblem */}
      <div
        aria-hidden="true"
        className="absolute inset-6 rounded-full opacity-45 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(57,255,20,0.42) 0%, rgba(255,201,51,0.18) 52%, transparent 74%)",
        }}
      />

      {/* Animated orbital SVG rings */}
      <svg
        aria-hidden="true"
        viewBox="0 0 420 420"
        className="pointer-events-none absolute inset-0 h-full w-full"
        fill="none"
      >
        {/* Outer rotating tactical dashed ring */}
        <g className="origin-center animate-orbit-cw">
          <circle
            cx="210"
            cy="210"
            r="196"
            stroke="#39FF14"
            strokeOpacity="0.28"
            strokeWidth="1.25"
            strokeDasharray="10 14"
          />
          <circle cx="210" cy="14" r="4.5" fill="#39FF14" />
          <circle cx="210" cy="406" r="3.5" fill="#FFC933" />
        </g>

        {/* Inner counter-rotating gold arc */}
        <g className="origin-center animate-orbit-ccw">
          <circle
            cx="210"
            cy="210"
            r="174"
            stroke="#FFC933"
            strokeOpacity="0.34"
            strokeWidth="1.5"
            strokeDasharray="70 120 35 160"
          />
          <circle cx="384" cy="210" r="3.5" fill="#39FF14" />
        </g>

        {/* Static corner HUD brackets */}
        <path
          d="M28 58V28H58M392 58V28H362M28 362V392H58M392 362V392H362"
          stroke="#39FF14"
          strokeOpacity="0.45"
          strokeWidth="2"
        />
      </svg>

      {/* Main floating PepeKong Mascot Coin Frame */}
      <div className="animate-float-slow relative z-10 aspect-square w-[74%] max-w-[300px] sm:w-[76%] sm:max-w-[318px]">
        <div className="relative h-full w-full overflow-hidden rounded-full border-2 border-[#39FF14]/65 bg-[#0B130D] p-1.5 shadow-[0_0_55px_rgba(57,255,20,0.28)]">
          <div className="relative h-full w-full overflow-hidden rounded-full border border-[#FFC933]/50">
            <Image
              src="/images/logo.jpg"
              alt="PepeKong — King of the Crypto Jungle official mascot emblem"
              fill
              priority
              sizes="(max-width: 768px) 270px, 320px"
              className="object-cover transition-transform duration-500 hover:scale-105"
            />
          </div>
        </div>

        {/* Floating HUD Status Pills */}
        <div className="tabular-mono absolute -top-2 -right-3 flex items-center gap-1.5 rounded-[4px] border border-[#39FF14]/45 bg-[#0B130D]/95 px-2.5 py-1 text-[11px] font-bold tracking-wider text-[#7CFF6B] shadow-lg backdrop-blur-sm">
          <span className="h-2 w-2 rounded-full bg-[#39FF14] animate-pulse" />
          LIVE ON SOL
        </div>

        <div className="tabular-mono absolute -bottom-2 -left-3 rounded-[4px] border border-[#FFC933]/45 bg-[#0B130D]/95 px-2.5 py-1 text-[11px] font-bold tracking-wider text-[#FFC933] shadow-lg backdrop-blur-sm">
          0% TAX · LP BURNED
        </div>
      </div>
    </div>
  );
}
