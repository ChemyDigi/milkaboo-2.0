import type { ReactNode } from "react";

export default function MenuLayout({ children }: { children: ReactNode }) {
  return (
    <div
      style={{ fontFamily: "var(--font-lato), sans-serif" }}
      className="milkaboo-products min-h-screen bg-[#FAF4EC] text-[#2B1D1B]"
    >
      {children}
    </div>
  );
}
