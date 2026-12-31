import { createFileRoute } from "@tanstack/react-router";
import { CategoriesOverviewView } from "@/components/views/categories-view";

export const Route = createFileRoute("/categories")({
  head: () => ({
    meta: [
      { title: "All Categories — Grocery, Food, 8 AM Fresh & Services | BandaGo" },
      {
        name: "description",
        content:
          "Browse every BandaGo category cleanly: Grocery, 1g+ loose ration, MorningMilk 8 AM dairy, food & 99 Store, runner, home workers, doctors, rooms & tuition.",
      },
    ],
  }),
  component: CategoriesOverviewView,
});
