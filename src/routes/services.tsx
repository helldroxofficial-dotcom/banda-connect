import { createFileRoute } from "@tanstack/react-router";
import type { ServicesTabId } from "@/lib/cms-store";
import { RunnerBuilder } from "@/components/views/runner-view";
import {
  DemandBoardView,
  HealthView,
  RoomsView,
  SkillsView,
  TutorsView,
  WorkersView,
} from "@/components/views/services-views";

const ALL_TABS: ServicesTabId[] = [
  "runner",
  "workers",
  "skills",
  "health",
  "rooms",
  "tutors",
  "demand",
];

export const Route = createFileRoute("/services")({
  validateSearch: (search: Record<string, unknown>): { tab: ServicesTabId } => ({
    tab: ALL_TABS.includes(search["tab"] as ServicesTabId)
      ? (search["tab"] as ServicesTabId)
      : "runner",
  }),
  head: () => ({
    meta: [
      { title: "Services & Task Runner — Workers, Health, Rooms & Tutors | BandaGo" },
      {
        name: "description",
        content:
          "Book AI Task Runner errands, Porter parcels, verified plumbers & electricians, doctors, lab tests, rooms and tutors across Banda.",
      },
    ],
  }),
  component: ServicesPage,
});

function ServicesPage() {
  const { tab } = Route.useSearch();
  if (tab === "workers") return <WorkersView />;
  if (tab === "skills") return <SkillsView />;
  if (tab === "health") return <HealthView />;
  if (tab === "rooms") return <RoomsView />;
  if (tab === "tutors") return <TutorsView />;
  if (tab === "demand") return <DemandBoardView />;
  return <RunnerBuilder initialMode="ai" />;
}
