import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useApp } from "@/lib/app-store";
import { myOrdersQuery } from "@/lib/queries";
import { DeliveryTrackView, type TrackableOrder } from "@/components/views/delivery-track-view";

export const Route = createFileRoute("/track")({
  head: () => ({
    meta: [
      { title: "Live Delivery Status | BandaGo" },
      {
        name: "description",
        content:
          "Track your active BandaGo order live on the map with rider ETA and step-by-step status.",
      },
    ],
  }),
  component: TrackLatestPage,
});

function TrackLatestPage() {
  const { user, area, profile } = useApp();
  const { data: orders = [] } = useQuery(myOrdersQuery(user?.id));
  const latest = orders[0];

  const order: TrackableOrder = latest
    ? {
        id: latest.id,
        status: latest.status,
        total: Number(latest.total),
        area: latest.area,
        address: latest.address,
        rider_name: latest.rider_name,
        payment_method: latest.payment_method,
        created_at: latest.created_at,
        items: Array.isArray(latest.items) ? (latest.items as TrackableOrder["items"]) : [],
      }
    : {
        id: "BG-LIVE27",
        status: "on_the_way",
        total: 184,
        area,
        address: profile?.address ?? `${area}, Banda`,
        rider_name: "Sonu Rider",
        payment_method: "cod",
        created_at: new Date().toISOString(),
        items: [
          { name: "Malai Paneer", qty: 1, price: 92, image_key: "morning-malai-paneer" },
          { name: "Fresh Fruit Bowl", qty: 1, price: 79, image_key: "morning-fruit-bowl" },
        ],
      };

  return <DeliveryTrackView order={order} isDemo={!latest} />;
}
