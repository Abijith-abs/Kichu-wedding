import { Cinzel, Cormorant_Garamond, Great_Vibes, Noto_Serif_Malayalam } from "next/font/google";

// Fonts are scoped to this route only (see Next.js "Font Optimization" docs).
const cinzel = Cinzel({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--d3-display",
  display: "swap",
});
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--d3-serif",
  display: "swap",
});
const greatVibes = Great_Vibes({
  subsets: ["latin"],
  weight: "400",
  variable: "--d3-script",
  display: "swap",
});
const malayalam = Noto_Serif_Malayalam({
  subsets: ["malayalam"],
  weight: ["400", "600", "700"],
  variable: "--d3-mal",
  display: "swap",
});

export default function Design3Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className={[cinzel.variable, cormorant.variable, greatVibes.variable, malayalam.variable].join(" ")}>
      {children}
    </div>
  );
}
