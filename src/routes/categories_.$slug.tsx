import { createFileRoute } from "@tanstack/react-router";
import { CategoryBrowserView } from "@/components/views/categories-view";

export const Route = createFileRoute("/categories_/$slug")({
  head: () => ({
    meta: [
      { title: "Browse Category | BandaGo" },
      {
        name: "description",
        content:
          "Browse products and customize loose ration weights with 15-minute delivery across Banda.",
      },
    ],
  }),
  component: CategoryDetailPage,
});

function CategoryDetailPage() {
  const { slug } = Route.useParams();
  return <CategoryBrowserView slug={slug} />;
}
