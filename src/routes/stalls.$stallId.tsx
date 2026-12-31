import { createFileRoute } from "@tanstack/react-router";
import { StallDetailView } from "@/components/views/food-views";

export const Route = createFileRoute("/stalls/$stallId")({
  head: () => ({
    meta: [{ title: "Stall Menu | BandaGo 99 Store" }],
  }),
  component: StallDetailPage,
});

function StallDetailPage() {
  const { stallId } = Route.useParams();
  return <StallDetailView stallId={stallId} />;
}
