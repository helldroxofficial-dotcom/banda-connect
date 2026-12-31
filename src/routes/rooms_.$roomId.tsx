import { createFileRoute } from "@tanstack/react-router";
import { ListingDetailView } from "@/components/views/listing-detail-view";

export const Route = createFileRoute("/rooms_/$roomId")({
  head: () => ({
    meta: [
      { title: "Room Details | BandaGo" },
      {
        name: "description",
        content:
          "View photos, rent breakdown, amenities, and book a zero-brokerage room visit in Banda.",
      },
    ],
  }),
  component: RoomDetailRoute,
});

function RoomDetailRoute() {
  const { roomId } = Route.useParams();
  return <ListingDetailView kind="room" listingId={roomId} />;
}
