import { createFileRoute } from "@tanstack/react-router";
import { ShopDetailView } from "@/components/views/market-views";

export const Route = createFileRoute("/shops_/$shopId")({
  head: () => ({
    meta: [{ title: "Local Shop Menu | BandaGo" }],
  }),
  component: ShopDetailPage,
});

function ShopDetailPage() {
  const { shopId } = Route.useParams();
  return <ShopDetailView shopId={shopId} />;
}
