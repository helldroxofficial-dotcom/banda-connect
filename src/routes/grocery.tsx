import { createFileRoute } from "@tanstack/react-router";
import { GroceryView } from "@/components/views/market-views";

export const Route = createFileRoute("/grocery")({
  head: () => ({
    meta: [
      { title: "Grocery & Loose Staples (1g+) | BandaGo" },
      {
        name: "description",
        content:
          "Shop loose & packaged daily grocery at below-MRP prices with 500g/1kg or custom weights (1g+) delivered fast in Banda.",
      },
    ],
  }),
  component: () => <GroceryView />,
});
