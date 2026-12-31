import { createFileRoute } from "@tanstack/react-router";
import { ListingDetailView } from "@/components/views/listing-detail-view";

export const Route = createFileRoute("/tutors_/$tutorId")({
  head: () => ({
    meta: [
      { title: "Tutor & Batch Details | BandaGo" },
      {
        name: "description",
        content:
          "View tutor subjects, batch timings, reviews, and book a free demo class in Banda.",
      },
    ],
  }),
  component: TutorDetailRoute,
});

function TutorDetailRoute() {
  const { tutorId } = Route.useParams();
  return <ListingDetailView kind="tutor" listingId={tutorId} />;
}
