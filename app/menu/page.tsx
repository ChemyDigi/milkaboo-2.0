import type { Metadata } from "next";
import ProductsPage from "@/components/ProductsPage";

export const metadata: Metadata = {
  title: "Menu | Milka Boo",
  description:
    "Discover Milka Boo's four signature handcrafted milk tea flavours: Green Apple, Rose, Custard, and Blackcurrant.",
};

export default function MenuPage() {
  return (
    <main className="min-h-[100svh] bg-[#ebe2f4]">
      <ProductsPage />
    </main>
  );
}
