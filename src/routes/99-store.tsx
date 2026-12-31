import { createFileRoute } from "@tanstack/react-router";
import { Store99View } from "@/components/views/food-views";

export const Route = createFileRoute("/99-store")({
  head: () => ({
    meta: [
      { title: "99 Store — Street Food & Famous Stalls | BandaGo" },
      {
        name: "description",
        content:
          "Explore Banda's ₹99 Store for chaat, samosa, pani puri, momos, and iconic street food stalls.",
      },
    ],
  }),
  component: () => <Store99View />,
});
