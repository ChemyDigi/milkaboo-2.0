import type { ReactNode } from "react";
import { Cormorant_Garamond, Sansita } from "next/font/google";
import localFont from "next/font/local";

const editorial = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-editorial",
  display: "swap",
});

const bherisi = localFont({
  src: "../../public/fonts/Bherisi-Regular.ttf",
  variable: "--font-bherisi",
  display: "swap",
});

const sansita = Sansita({
  weight: ["400", "700", "800", "900"],
  variable: "--font-sansita",
  subsets: ["latin"],
});

export default function MenuLayout({ children }: { children: ReactNode }) {
  return (
    <div
      className={`${editorial.variable} ${bherisi.variable} ${sansita.variable} milkaboo-products min-h-screen bg-[#FAF4EC] text-[#2B1D1B]`}
    >
      {children}
    </div>
  );
}
