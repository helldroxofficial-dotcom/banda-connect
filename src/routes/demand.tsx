import { createFileRoute } from "@tanstack/react-router";
import { DemandBoardView } from "@/components/views/services-views";

export const Route = createFileRoute("/demand")({
  head: () => ({
    meta: [
      { title: "Demand Board — Post Your Need | BandaGo" },
      {
        name: "description",
        content:
          "Post custom needs or heavy E-Rickshaw requests and let local Banda vendors and workers contact you.",
      },
    ],
  }),
  component: () => <DemandBoardView />,
});
