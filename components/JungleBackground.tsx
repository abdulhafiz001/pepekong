export function JungleBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      {/* Subtle top emerald & gold ambient aura */}
      <div
        className="absolute -top-40 left-1/2 h-[540px] w-[960px] -translate-x-1/2 rounded-full opacity-25 blur-[130px]"
        style={{
          background:
            "radial-gradient(circle, rgba(57,255,20,0.38) 0%, rgba(16,185,129,0.16) 45%, transparent 72%)",
        }}
      />
      <div
        className="absolute top-[42%] -right-40 h-[420px] w-[420px] rounded-full opacity-15 blur-[120px]"
        style={{
          background:
            "radial-gradient(circle, rgba(255,201,51,0.32) 0%, transparent 70%)",
        }}
      />

      {/* Lightweight inline SVG cyber-jungle grid & glowing spores */}
      <svg
        className="h-full w-full opacity-[0.42]"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <pattern
            id="jungle-grid"
            width="64"
            height="64"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 64 0 L 0 0 0 64"
              fill="none"
              stroke="rgba(57, 255, 20, 0.055)"
              strokeWidth="1"
            />
            <circle cx="0" cy="0" r="1.2" fill="rgba(57, 255, 20, 0.16)" />
          </pattern>
          <radialGradient id="spore-green" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#39FF14" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#39FF14" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="spore-gold" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFC933" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#FFC933" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="100%" height="100%" fill="url(#jungle-grid)" />

        {/* Subtle animated jungle firefly spores */}
        <g className="animate-spore" style={{ animationDelay: "0s" }}>
          <circle cx="12%" cy="18%" r="3" fill="url(#spore-green)" />
        </g>
        <g className="animate-spore" style={{ animationDelay: "1.4s" }}>
          <circle cx="84%" cy="14%" r="3.5" fill="url(#spore-gold)" />
        </g>
        <g className="animate-spore" style={{ animationDelay: "2.6s" }}>
          <circle cx="28%" cy="46%" r="2.5" fill="url(#spore-green)" />
        </g>
        <g className="animate-spore" style={{ animationDelay: "0.8s" }}>
          <circle cx="76%" cy="54%" r="3" fill="url(#spore-green)" />
        </g>
        <g className="animate-spore" style={{ animationDelay: "3.2s" }}>
          <circle cx="16%" cy="78%" r="3.2" fill="url(#spore-gold)" />
        </g>
        <g className="animate-spore" style={{ animationDelay: "1.9s" }}>
          <circle cx="91%" cy="82%" r="2.8" fill="url(#spore-green)" />
        </g>
      </svg>
    </div>
  );
}
