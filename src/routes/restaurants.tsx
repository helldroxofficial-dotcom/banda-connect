import { createFileRoute } from "@tanstack/react-router";
import { FoodHubView } from "@/components/views/food-views";

export const Route = createFileRoute("/restaurants")({
  head: () => ({
    meta: [
      { title: "Food & Meals — BandaGo" },
      {
        name: "description",
        content:
          "Explore the full BandaGo Food Hub with 99 Store bites, famous stalls, thalis, biryani and family meals.",
      },
    ],
  }),
  component: () => <FoodHubView initialCategory="all" />,
});
