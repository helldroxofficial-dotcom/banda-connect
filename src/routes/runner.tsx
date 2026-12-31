import { createFileRoute } from "@tanstack/react-router";
import { RunnerBuilder } from "@/components/views/runner-view";

export const Route = createFileRoute("/runner")({
  head: () => ({
    meta: [
      { title: "Banda Task Runner — AI Auto & Multi-Stop Errands | BandaGo" },
      {
        name: "description",
        content:
          "Send a local rider for multi-stop shopping, food pickup, or errands across Banda with automatic route distance and live tracking.",
      },
    ],
  }),
  component: () => <RunnerBuilder initialMode="ai" />,
});
