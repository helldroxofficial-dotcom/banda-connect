import { createFileRoute } from "@tanstack/react-router";
import {
  FoodSubNav,
  FamousStallsSection,
  QuickBitesSection,
  RestaurantDetailView,
  RestaurantsView,
  StallDetailView,
  Store99View,
} from "@/components/views/food-views";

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
      { title: "Food Club & 99 Store — Street Food, Stalls & Restaurants | BandaGo" },
      {
        name: "description",
        content:
          "Explore the ₹99 Store for famous Banda chaat, samosa, pani puri, momos & iconic stalls, plus top family restaurants delivered hot.",
      },
    ],
  }),
  component: FoodClub,
});

function FoodClub() {
  const { tab, stall, restaurant } = Route.useSearch();
  if (stall) return <StallDetailView stallId={stall} />;
  if (restaurant) return <RestaurantDetailView restaurantId={restaurant} />;
  if (tab === "99store") return <Store99View initialFilter="both" />;
  if (tab === "bites") return <Store99View initialFilter="bites" />;
  if (tab === "stalls") return <Store99View initialFilter="stalls" />;
  if (tab === "restaurants") return <RestaurantsView />;

  return (
    <div className="space-y-6">
      <FoodSubNav active="all" />
      <QuickBitesSection />
      <FamousStallsSection />
      <RestaurantsView showNav={false} />
    </div>
  );
}
