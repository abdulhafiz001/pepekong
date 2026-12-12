interface DividerProps {
  flip?: boolean;
  accent?: "neon" | "gold";
  topBg?: string;
  bottomBg?: string;
}

/**
 * Smooth wavy cyber-jungle canopy divider with glowing vector contour line
 */
export function JungleWaveDivider({
  flip = false,
  accent = "neon",
  bottomBg = "#09100B",
}: DividerProps) {
  const strokeColor = accent === "gold" ? "#FFC933" : "#39FF14";
  const glowColor =
    accent === "gold" ? "rgba(255,201,51,0.35)" : "rgba(57,255,20,0.35)";

  return (
    <div
      aria-hidden="true"
      className={`relative w-full overflow-hidden leading-none select-none ${
        flip ? "rotate-180" : ""
      }`}
    >
      <svg
        viewBox="0 0 1440 76"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="block h-[42px] w-full sm:h-[60px] md:h-[76px]"
        preserveAspectRatio="none"
      >
        {/* Back subtle layer */}
        <path
          d="M0 36C180 68 340 4 540 28C740 52 920 6 1120 34C1260 54 1365 44 1440 28V76H0V36Z"
          fill={bottomBg}
          fillOpacity="0.45"
        />
        {/* Primary wave body */}
        <path
          d="M0 46C210 10 390 66 640 38C890 10 1080 68 1290 36C1355 26 1405 28 1440 34V76H0V46Z"
          fill={bottomBg}
        />
        {/* Crisp neon/gold contour highlight */}
        <path
          d="M0 46C210 10 390 66 640 38C890 10 1080 68 1290 36C1355 26 1405 28 1440 34"
          stroke={strokeColor}
          strokeOpacity="0.42"
          strokeWidth="1.5"
          style={{ filter: `drop-shadow(0 0 6px ${glowColor})` }}
        />
      </svg>
    </div>
  );
}

/**
 * Angular topographic / arcade circuit divider matching Chakra Petch geometry
 */
export function TacticalRidgeDivider({
  accent = "neon",
}: {
  accent?: "neon" | "gold";
}) {
  const stroke = accent === "gold" ? "#FFC933" : "#39FF14";
  return (
    <div
      aria-hidden="true"
      className="relative w-full overflow-hidden py-2 select-none"
    >
      <svg
        viewBox="0 0 1440 38"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="block h-[24px] w-full sm:h-[34px]"
        preserveAspectRatio="none"
      >
        <path
          d="M0 19H410L438 6H645L672 30H890L918 11H1140L1168 19H1440"
          stroke={stroke}
          strokeOpacity="0.32"
          strokeWidth="1.5"
        />
        <path
          d="M0 24H416L442 12H640L668 35H894L922 16H1136L1164 24H1440"
          stroke={stroke}
          strokeOpacity="0.1"
          strokeWidth="1"
        />
        <circle cx="438" cy="6" r="3" fill={stroke} fillOpacity="0.85" />
        <circle cx="672" cy="30" r="3" fill={stroke} fillOpacity="0.85" />
        <circle cx="918" cy="11" r="3" fill={stroke} fillOpacity="0.85" />
      </svg>
    </div>
  );
}
