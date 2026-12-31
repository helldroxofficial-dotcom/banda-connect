import { createFileRoute } from "@tanstack/react-router";
import { RestaurantDetailView } from "@/components/views/food-views";

export const Route = createFileRoute("/restaurants_/$restaurantId")({
  head: () => ({
    meta: [{ title: "Restaurant Menu | BandaGo" }],
  }),
  component: RestaurantDetailPage,
});

function RestaurantDetailPage() {
  const { restaurantId } = Route.useParams();
  return <RestaurantDetailView restaurantId={restaurantId} />;
}
