import { Link } from "@tanstack/react-router";
import { Zap } from "lucide-react";
import { useApp } from "@/lib/app-store";

export function AppFooter() {
  const { t } = useApp();

  const columns = [
    {
      heading: t("Shopping", "शॉपिंग"),
      links: [
        { to: "/morning-milk", label: t("MorningMilk (Fresh Dairy)", "मॉर्निंग मिल्क (डेयरी)") },
        {
          to: "/morning-goods",
          label: t("MorningGoods (Fresh Produce)", "मॉर्निंग गुड्स (ताज़ा)"),
        },
        { to: "/categories", label: t("All Categories", "सभी कैटेगरी") },
        { to: "/grocery", label: t("Grocery (1g+ Loose)", "किराना (खुला 1g+)") },
        { to: "/shops", label: t("Local Shops", "लोकल दुकानें") },
        { to: "/99-store", label: t("99 Store", "99 स्टोर") },
        { to: "/restaurants", label: t("Restaurants", "रेस्टोरेंट") },
        { to: "/food", label: t("Food & Meals", "फूड व मील्स") },
        { to: "/market", label: t("Market Hub", "बांदा मार्केट") },
      ],
    },
    {
      heading: t("Runner & Delivery", "रनर और डिलीवरी"),
      links: [
        { to: "/runner", label: t("BandaGo Task Runner", "BandaGo टास्क रनर") },
        { to: "/porter", label: t("Porter Parcel", "पोर्टर पार्सल") },
        { to: "/demand", label: t("E-Rickshaw & Demands", "ई-रिक्शा व डिमांड") },
      ],
    },
    {
      heading: t("Local Services", "लोकल सेवाएं"),
      links: [
        { to: "/workers", label: t("Workers (₹99 Visit)", "मिस्त्री (₹99 विज़िट)") },
        { to: "/skills", label: t("Local Skills", "लोकल स्किल") },
        { to: "/health", label: t("Doctors & Labs", "डॉक्टर व लैब") },
        { to: "/rooms", label: t("Rooms on Rent", "किराए के कमरे") },
        { to: "/tutors", label: t("Tutors & Coaching", "ट्यूशन व कोचिंग") },
      ],
    },
    {
      heading: t("Account & Partners", "खाता और पार्टनर"),
      links: [
        { to: "/orders", label: t("My Orders", "मेरे ऑर्डर") },
        { to: "/profile", label: t("Profile & Wallet", "प्रोफ़ाइल व वॉलेट") },
        { to: "/sell", label: t("List Your Business", "कारोबार जोड़ें") },
        { to: "/delivery", label: t("Delivery Partner", "डिलीवरी पार्टनर") },
        { to: "/help", label: t("Help & Policies", "मदद व नीतियां") },
      ],
    },
  ];

  return (
    <footer className="mt-10 border-t border-border/70 bg-card/80 backdrop-blur">
      <div className="mx-auto max-w-5xl px-4 py-8">
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
          {columns.map((col) => (
            <div key={col.heading} className="space-y-2.5">
              <h3 className="text-xs font-extrabold tracking-tight text-foreground">
                {col.heading}
              </h3>
              <ul className="space-y-1.5">
                {col.links.map((link) => (
                  <li key={link.to}>
                    <Link
                      to={link.to}
                      className="text-xs font-medium text-muted-foreground transition-colors hover:text-primary"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-border/70 pt-4 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <p className="flex items-center gap-1.5 font-extrabold text-foreground">
            <span className="grid h-5 w-5 place-items-center rounded-md bg-primary text-primary-foreground">
              <Zap className="h-3 w-3 fill-current" />
            </span>
            Banda<span className="-ml-1 text-primary">Go</span> · Banda, Uttar Pradesh
          </p>
          <p>
            {t(
              "15-min delivery · Below MRP · Flat ₹99 repair visits · 7-day warranty",
              "15 मिनट डिलीवरी · MRP से कम · ₹99 विज़िट · 7 दिन वारंटी",
            )}
          </p>
        </div>
      </div>
    </footer>
  );
}
