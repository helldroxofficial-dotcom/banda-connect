import { createFileRoute } from "@tanstack/react-router";
import { TutorsView } from "@/components/views/services-views";

export const Route = createFileRoute("/tutors")({
  head: () => ({
    meta: [
      { title: "Home Tutors & Coaching | BandaGo" },
      {
        name: "description",
        content:
          "Connect with verified home tutors and subject teachers across Banda for school and competitive exams.",
      },
    ],
  }),
  component: () => <TutorsView />,
});
