import { createFileRoute } from "@tanstack/react-router";
import { RestaurantsView } from "@/components/views/food-views";

export const Route = createFileRoute("/restaurants")({
  head: () => ({
    meta: [
      { title: "Restaurants & Family Kitchens | BandaGo" },
      {
        name: "description",
        content:
          "Order thalis, biryani, North Indian, and Chinese freshly packed from top Banda restaurants.",
      },
    ],
  }),
  component: () => <RestaurantsView />,
});
