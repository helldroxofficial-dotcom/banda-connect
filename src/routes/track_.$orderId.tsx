import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useApp } from "@/lib/app-store";
import { myOrdersQuery } from "@/lib/queries";
import { readLocalRunnerOrders } from "@/lib/runner-parser";
import { DeliveryTrackView, type TrackableOrder } from "@/components/views/delivery-track-view";

export const Route = createFileRoute("/track_/$orderId")({
  head: () => ({
    meta: [
      { title: "Track Order Live | BandaGo" },
      {
        name: "description",
        content: "Live map tracking and delivery status updates for your BandaGo order.",
      },
    ],
  }),
  component: TrackOrderByIdPage,
});

function TrackOrderByIdPage() {
  const { orderId } = Route.useParams();
  const { user, area, profile } = useApp();
  const { data: orders = [] } = useQuery(myOrdersQuery(user?.id));

  const remote = orders.find((o) => o.id === orderId);
  const local = !remote ? readLocalRunnerOrders().find((o) => o.id === orderId) : undefined;

  const order: TrackableOrder = remote
    ? {
        id: remote.id,
        status: remote.status,
        total: Number(remote.total),
        area: remote.area,
        address: remote.address,
        rider_name: remote.rider_name,
        payment_method: remote.payment_method,
        created_at: remote.created_at,
        items: Array.isArray(remote.items) ? (remote.items as TrackableOrder["items"]) : [],
      }
    : local
      ? {
          id: local.id,
          status: local.status,
          total: Number(local.total),
          area,
          address: profile?.address ?? `${area}, Banda`,
          rider_name: local.rider_name,
          payment_method: local.payment_method,
          created_at: local.created_at,
          items: local.items,
        }
      : {
          id: orderId,
          status: "on_the_way",
          total: 184,
          area,
          address: profile?.address ?? `${area}, Banda`,
          rider_name: "Sonu Rider",
          payment_method: "cod",
          created_at: new Date().toISOString(),
          items: [
            { name: "Malai Paneer", qty: 1, price: 92, image_key: "morning-malai-paneer" },
            { name: "Fresh Juice", qty: 1, price: 59, image_key: "morning-fresh-juice" },
          ],
        };

  return <DeliveryTrackView order={order} isDemo={!remote && !local} />;
}
