import { createFileRoute } from "@tanstack/react-router";
import { RunnerBuilder } from "@/components/views/runner-view";

export const Route = createFileRoute("/porter")({
  head: () => ({
    meta: [
      { title: "Porter Parcel Delivery & E-Rickshaw Load | BandaGo" },
      {
        name: "description",
        content:
          "Fast point-to-point parcel delivery in Banda up to 10kg by bike, or request a local E-Rickshaw for heavier loads.",
      },
    ],
  }),
  component: () => <RunnerBuilder initialMode="porter" />,
});
