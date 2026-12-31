import { createFileRoute } from "@tanstack/react-router";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { faqs, FEES } from "@/lib/local-data";
import { useApp, rupees } from "@/lib/app-store";

export const Route = createFileRoute("/help")({
  head: () => ({
    meta: [
      { title: "Help & Policies — Delivery & Warranty | BandaGo" },
      {
        name: "description",
        content:
          "Understand BandaGo delivery charges, free delivery above ₹149, 7-day warranty, no-overcharging promise and MorningMilk daily delivery.",
      },
      { property: "og:title", content: "BandaGo Help & Policies" },
      {
        property: "og:description",
        content:
          "Delivery fees, 7-day warranty, MorningMilk daily delivery and stall pickup explained.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Help,
});

function Help() {
  const { t } = useApp();
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-xl font-extrabold tracking-tight">
        {t("Help & policies", "मदद और नीतियां")}
      </h1>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Stat
          label={t("Free delivery above", "फ्री डिलीवरी")}
          value={rupees(FEES.freeDeliveryAbove)}
        />
        <Stat
          label={t("Express (15 min)", "एक्सप्रेस (15 मिनट)")}
          value={rupees(FEES.expressFee)}
        />
        <Stat label={t("Packaging", "पैकेजिंग")} value={rupees(FEES.packaging)} />
        <Stat label={t("MorningMilk slot", "मॉर्निंग मिल्क")} value="8 AM" />
      </div>

      <Accordion type="single" collapsible className="crisp-panel px-4">
        {faqs.map((f, i) => (
          <AccordionItem key={i} value={`i${i}`}>
            <AccordionTrigger className="text-left text-sm font-bold">{f.q}</AccordionTrigger>
            <AccordionContent className="text-sm text-muted-foreground">{f.a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>

      <div className="rounded-xl border border-primary/25 bg-primary-soft/50 p-4 text-xs font-medium text-foreground">
        {t(
          "Support: 7 AM – 11 PM daily. Call the number in your order screen or ask Banda Mitra AI.",
          "सपोर्ट: रोज़ सुबह 7 से रात 11 बजे तक। ऑर्डर स्क्रीन पर दिए नंबर पर कॉल करें या बांदा मित्र AI से पूछें।",
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="crisp-panel p-3.5">
      <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-lg font-black tabular-nums text-foreground">{value}</p>
    </div>
  );
}
