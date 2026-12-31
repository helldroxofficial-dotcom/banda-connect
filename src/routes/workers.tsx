import { createFileRoute } from "@tanstack/react-router";
import { WorkersView } from "@/components/views/services-views";

export const Route = createFileRoute("/workers")({
  head: () => ({
    meta: [
      { title: "Verified Workers — Plumber, Electrician & Mechanic | BandaGo" },
      {
        name: "description",
        content:
          "Book verified local plumbers, electricians, mechanics, and carpenters across Banda with fixed ₹99 visit charges.",
      },
    ],
  }),
  component: () => <WorkersView />,
});
