import { createFileRoute } from "@tanstack/react-router";
import { HealthView } from "@/components/views/services-views";

export const Route = createFileRoute("/health")({
  head: () => ({
    meta: [
      { title: "Health — Doctors & Home Lab Tests | BandaGo" },
      {
        name: "description",
        content:
          "Find trusted doctors, clinics, and doorstep blood test packages in Banda with transparent pricing.",
      },
    ],
  }),
  component: () => <HealthView />,
});
