import type { Metadata, Viewport } from "next";
import { Chakra_Petch, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const chakraPetch = Chakra_Petch({
  variable: "--font-chakra-petch",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

function getSiteUrl(): URL {
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return new URL(process.env.NEXT_PUBLIC_SITE_URL);
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return new URL(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  }
  if (process.env.VERCEL_URL) {
    return new URL(`https://${process.env.VERCEL_URL}`);
  }
  return new URL("http://localhost:3000");
}

export const metadata: Metadata = {
  metadataBase: getSiteUrl(),
  title: "PepeKong ($PEPEKONG) — King of the Crypto Jungle on Solana",
  description:
    "PepeKong has launched on Solana. Get ready to ape $PEPEKONG — 0% tax, 100% liquidity burned, pure meme dominance. Verify the contract and join the jungle troop.",
  keywords: [
    "PepeKong",
    "$PEPEKONG",
    "Solana memecoin",
    "Solana token",
    "DexScreener",
    "crypto jungle",
  ],
  openGraph: {
    title: "PepeKong ($PEPEKONG) — King of the Crypto Jungle",
    description:
      "PepeKong has launched on Solana. Copy the verified CA, track live charts, and ape with the jungle troop.",
    type: "website",
    images: [{ url: "/images/logo.jpg", width: 800, height: 800, alt: "PepeKong" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "PepeKong ($PEPEKONG) — King of the Crypto Jungle",
    description:
      "PepeKong has launched on Solana. Get ready to ape $PEPEKONG.",
    images: ["/images/logo.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#060B07",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${chakraPetch.variable} ${jetbrainsMono.variable} h-full scroll-smooth antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#060B07] text-[#EEF7F0] selection:bg-[#39FF14] selection:text-[#041106] overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
