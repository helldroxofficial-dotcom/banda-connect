import { createFileRoute } from "@tanstack/react-router";
import { SkillsView } from "@/components/views/services-views";

export const Route = createFileRoute("/skills")({
  head: () => ({
    meta: [
      { title: "Local Skill Pros & Creators | BandaGo" },
      {
        name: "description",
        content:
          "Discover trusted Banda photographers, designers, editors, and skilled local professionals.",
      },
    ],
  }),
  component: () => <SkillsView />,
});
