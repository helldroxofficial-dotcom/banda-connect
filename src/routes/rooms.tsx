import { createFileRoute } from "@tanstack/react-router";
import { RoomsView } from "@/components/views/services-views";

export const Route = createFileRoute("/rooms")({
  head: () => ({
    meta: [
      { title: "Rooms & Rentals in Banda | BandaGo" },
      {
        name: "description",
        content:
          "Browse verified student rooms, flats, and PG rentals near Civil Lines, Station Road, and across Banda.",
      },
    ],
  }),
  component: () => <RoomsView />,
});
