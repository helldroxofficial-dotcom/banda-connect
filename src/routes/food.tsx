import { createFileRoute } from "@tanstack/react-router";
import { FoodHubView, RestaurantDetailView, StallDetailView } from "@/components/views/food-views";

type FoodTab = "all" | "99store" | "bites" | "stalls" | "restaurants";
const FOOD_TABS: FoodTab[] = ["all", "99store", "bites", "stalls", "restaurants"];

export const Route = createFileRoute("/food")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { tab: FoodTab; stall?: string; restaurant?: string } => ({
    tab: FOOD_TABS.includes(search["tab"] as FoodTab) ? (search["tab"] as FoodTab) : "all",
    ...(typeof search["stall"] === "string" ? { stall: search["stall"] as string } : {}),
    ...(typeof search["restaurant"] === "string"
      ? { restaurant: search["restaurant"] as string }
      : {}),
  }),
  head: () => ({
    meta: [
      { title: "Food & 99 Store — Street Food, Stalls & Meals | BandaGo" },
      {
        name: "description",
        content:
          "Explore Food & Meals with ₹99 Store bites, famous stalls, family meals and live remaining slots.",
      },
    ],
  }),
  component: FoodClub,
});

function FoodClub() {
  const { tab, stall, restaurant } = Route.useSearch();
  if (stall) return <StallDetailView stallId={stall} />;
  if (restaurant) return <RestaurantDetailView restaurantId={restaurant} />;
  if (tab === "99store" || tab === "bites") return <FoodHubView initialCategory="99store" />;
  if (tab === "stalls") return <FoodHubView initialCategory="chaat" />;
  if (tab === "restaurants") return <FoodHubView initialCategory="meals" />;
  return <FoodHubView initialCategory="all" />;
}
