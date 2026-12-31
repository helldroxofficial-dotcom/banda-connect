import { createFileRoute } from "@tanstack/react-router";
import { GroceryView, ShopDetailView, ShopsView } from "@/components/views/market-views";

type Tab = "grocery" | "shops";

export const Route = createFileRoute("/market")({
  validateSearch: (search: Record<string, unknown>): { tab: Tab; shop?: string } => ({
    tab: search["tab"] === "shops" ? "shops" : "grocery",
    ...(typeof search["shop"] === "string" ? { shop: search["shop"] as string } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Banda Market — Grocery & Local Shops | BandaGo" },
      {
        name: "description",
        content:
          "Shop loose & packaged daily grocery at below-MRP prices with default 500g/1kg or custom weights, plus trusted Local Shops across Banda.",
      },
    ],
  }),
  component: Market,
});

function Market() {
  const { tab, shop } = Route.useSearch();
  if (shop) return <ShopDetailView shopId={shop} />;
  if (tab === "shops") return <ShopsView />;
  return <GroceryView />;
}
