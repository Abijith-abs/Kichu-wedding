import {
  Cormorant_Garamond,
  Great_Vibes,
  Lato,
  Noto_Serif_Malayalam,
  Playfair_Display,
} from "next/font/google";

// Fonts are scoped to this route only (see Next.js "Font Optimization" docs).
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--d1-serif",
  display: "swap",
});
const greatVibes = Great_Vibes({
  subsets: ["latin"],
  weight: "400",
  variable: "--d1-script",
  display: "swap",
});
const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--d1-display",
  display: "swap",
});
const lato = Lato({
  subsets: ["latin"],
  weight: ["300", "400", "700"],
  variable: "--d1-sans",
  display: "swap",
});
const malayalam = Noto_Serif_Malayalam({
  subsets: ["malayalam"],
  weight: ["400", "600"],
  variable: "--d1-mal",
  display: "swap",
});

export default function Design1Layout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className={[
        cormorant.variable,
        greatVibes.variable,
        playfair.variable,
        lato.variable,
        malayalam.variable,
      ].join(" ")}
    >
      {children}
    </div>
  );
}
