import type { Metadata } from "next";
import "../christmas.css";

export const metadata: Metadata = {
  title: "Christmas AR test dot | Milka Boo",
  robots: { index: false },
};

/** A blank sheet with one dot: print it, or leave it open on a screen and point the phone at it. */
export default function TestDotPage() {
  return (
    <main className="xmas-dot">
      <div className="xmas-dot__mark" />
      <p className="xmas-dot__caption">
        Milka Boo Christmas AR · test marker. Print this page, or keep it on screen, and point your phone at the dot.
      </p>
    </main>
  );
}
