import { createFileRoute } from "@tanstack/react-router";
import { ShopsView } from "@/components/views/market-views";

export const Route = createFileRoute("/shops")({
  head: () => ({
    meta: [
      { title: "Local Shops — Sweets, Cosmetics & Books | BandaGo" },
      {
        name: "description",
        content:
          "Order from trusted Banda local shops with one flat delivery fee (free above ₹149).",
      },
    ],
  }),
  component: () => <ShopsView />,
});
