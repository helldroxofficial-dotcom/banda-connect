import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Search,
  Share2,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useApp, rupees } from "@/lib/app-store";
import { useCms } from "@/lib/cms-store";
import { img } from "@/lib/images";
import { categoriesQuery, productsQuery, type Product } from "@/lib/queries";
import { allMorningItems, type MorningItem } from "@/lib/morning-data";
import { ProductCard } from "@/components/app/product-card";
import { LooseGroceryCard } from "@/components/app/loose-card";
import { MorningProductCard } from "@/components/app/morning-card";
import { QtyButton } from "@/components/app/qty-button";

type CatTile = {
  id: string;
  labelEn: string;
  labelHi: string;
  imageKey: string;
  to: string;
  search?: Record<string, string>;
  tint?: "neutral" | "mint" | "amber" | "soft";
};

type CatSection = {
  id: string;
  titleEn: string;
  titleHi: string;
  tiles: CatTile[];
  spotlight?: boolean;
};

export const CATEGORY_SECTIONS: CatSection[] = [
  {
    id: "grocery-kitchen",
    titleEn: "Grocery & Kitchen",
    titleHi: "किराना व रसोई",
    tiles: [
      {
        id: "vegetables-fruits",
        labelEn: "Vegetables & Fruits",
        labelHi: "सब्ज़ी व फल",
        imageKey: "morning-sabzi-basket",
        to: "/categories/vegetables-fruits",
      },
      {
        id: "atta-rice-dal",
        labelEn: "Atta, Rice & Dal",
        labelHi: "आटा, चावल व दाल",
        imageKey: "grocery-atta",
        to: "/categories/atta-rice-dal",
      },
      {
        id: "oil-ghee-masala",
        labelEn: "Oil, Ghee & Masala",
        labelHi: "तेल, घी व मसाले",
        imageKey: "grocery-mustard-oil",
        to: "/categories/oil-ghee-masala",
      },
      {
        id: "dairy-bread-eggs",
        labelEn: "Dairy, Bread & Eggs",
        labelHi: "डेयरी व अंडे",
        imageKey: "morning-milk-bottle",
        to: "/categories/dairy-bread-eggs",
      },
      {
        id: "tea-coffee-sugar",
        labelEn: "Tea, Coffee & Sugar",
        labelHi: "चाय व चीनी",
        imageKey: "grocery-tea",
        to: "/categories/tea-coffee-sugar",
      },
      {
        id: "loose-ration",
        labelEn: "Loose Ration (1g+)",
        labelHi: "खुला राशन (1g+)",
        imageKey: "grocery-pulses",
        to: "/categories/loose-ration",
      },
      {
        id: "snacks-namkeen",
        labelEn: "Chips & Namkeen",
        labelHi: "चिप्स व नमकीन",
        imageKey: "grocery-namkeen",
        to: "/categories/snacks-namkeen",
      },
      {
        id: "biscuits-bakery",
        labelEn: "Bakery & Biscuits",
        labelHi: "बेकरी व बिस्किट",
        imageKey: "grocery-biscuits",
        to: "/categories/biscuits-bakery",
      },
    ],
  },
  {
    id: "food-meals",
    titleEn: "Food & Meals",
    titleHi: "फूड व मील्स",
    tiles: [
      {
        id: "99-store",
        labelEn: "99 Store Bites",
        labelHi: "99 स्टोर बाइट्स",
        imageKey: "street-samosa",
        to: "/categories/99-store-bites",
      },
      {
        id: "chaat-golgappe",
        labelEn: "Chaat & Golgappe",
        labelHi: "चाट व गोलगप्पे",
        imageKey: "street-golgappe",
        to: "/food",
        search: { tab: "stalls" },
      },
      {
        id: "famous-stalls",
        labelEn: "Momos & Stalls",
        labelHi: "मोमोज व स्टॉल",
        imageKey: "street-momos",
        to: "/food",
        search: { tab: "all" },
      },
      {
        id: "meals-thalis",
        labelEn: "Meals & Thalis",
        labelHi: "थाली व मील्स",
        imageKey: "restaurant-anand",
        to: "/food",
        search: { tab: "restaurants" },
      },
    ],
  },
  {
    id: "morning-fresh",
    titleEn: "Morning Fresh · 8 AM",
    titleHi: "सुबह 8 AM फ्रेश",
    tiles: [
      {
        id: "morning-milk",
        labelEn: "MorningMilk",
        labelHi: "मॉर्निंग मिल्क",
        imageKey: "morning-milk-bottle",
        to: "/morning-milk",
      },
      {
        id: "curd-paneer",
        labelEn: "Dahi & Malai Paneer",
        labelHi: "दही व पनीर",
        imageKey: "morning-malai-paneer",
        to: "/categories/curd-paneer",
      },
      {
        id: "fruit-salads",
        labelEn: "Fruit Bowls & Salads",
        labelHi: "फ्रूट बाउल व सलाद",
        imageKey: "morning-fruit-bowl",
        to: "/categories/fruit-salads",
      },
      {
        id: "cold-juices",
        labelEn: "Fresh Juices",
        labelHi: "ताज़ा जूस",
        imageKey: "morning-fresh-juice",
        to: "/categories/fresh-juices",
      },
    ],
  },
  {
    id: "services-help",
    titleEn: "Services & City Help",
    titleHi: "सेवाएं व मदद",
    tiles: [
      {
        id: "task-runner",
        labelEn: "Task Runner",
        labelHi: "टास्क रनर",
        imageKey: "runner",
        to: "/runner",
      },
      {
        id: "porter",
        labelEn: "Porter & Shifting",
        labelHi: "पोर्टर व शिफ्टिंग",
        imageKey: "banner-local-shops",
        to: "/porter",
      },
      {
        id: "workers",
        labelEn: "Home Workers",
        labelHi: "मिस्त्री व वर्कर",
        imageKey: "worker-electrician",
        to: "/workers",
      },
      {
        id: "skills",
        labelEn: "Tech & Repairs",
        labelHi: "रिपेयर व स्किल",
        imageKey: "skill-repair",
        to: "/skills",
      },
    ],
  },
  {
    id: "health-stay",
    titleEn: "Health, Stay & Learning",
    titleHi: "स्वास्थ्य, कमरे व ट्यूशन",
    tiles: [
      {
        id: "health",
        labelEn: "Doctors & Labs",
        labelHi: "डॉक्टर व लैब",
        imageKey: "doctor-1",
        to: "/health",
      },
      {
        id: "rooms",
        labelEn: "Rooms & PG",
        labelHi: "कमरे व पीजी",
        imageKey: "shop-general",
        to: "/rooms",
      },
      {
        id: "tutors",
        labelEn: "Home Tuition",
        labelHi: "होम ट्यूशन",
        imageKey: "shop-books",
        to: "/tutors",
      },
      {
        id: "demand",
        labelEn: "City Requests",
        labelHi: "शहर की मांग",
        imageKey: "banner-market-fresh",
        to: "/demand",
      },
    ],
  },
  {
    id: "local-shops",
    titleEn: "Local Shops & More",
    titleHi: "लोकल दुकानें व अन्य",
    tiles: [
      {
        id: "shops-general",
        labelEn: "General Stores",
        labelHi: "जनरल स्टोर",
        imageKey: "shop-general",
        to: "/shops",
      },
      {
        id: "shops-sweets",
        labelEn: "Sweets & Bakery",
        labelHi: "मिठाई व बेकरी",
        imageKey: "shop-sweets",
        to: "/shops",
      },
      {
        id: "shops-books",
        labelEn: "Books & Stationery",
        labelHi: "किताबें व स्टेशनरी",
        imageKey: "shop-books",
        to: "/shops",
      },
      {
        id: "subscriptions",
        labelEn: "8 AM Subscriptions",
        labelHi: "डेली सब्सक्रिप्शन",
        imageKey: "morning-dahi-bowl",
        to: "/subscriptions",
      },
    ],
  },
  {
    id: "spotlight",
    titleEn: "Stores in spotlight",
    titleHi: "प्रमुख स्टोर",
    spotlight: true,
    tiles: [
      {
        id: "spot-99",
        labelEn: "99 Store",
        labelHi: "99 स्टोर",
        imageKey: "street-samosa",
        to: "/99-store",
        tint: "amber",
      },
      {
        id: "spot-dairy",
        labelEn: "8 AM Dairy",
        labelHi: "8 AM डेयरी",
        imageKey: "morning-dahi-bowl",
        to: "/morning-milk",
        tint: "mint",
      },
      {
        id: "spot-loose",
        labelEn: "Loose 1g+",
        labelHi: "खुला 1g+",
        imageKey: "grocery-rice",
        to: "/categories/loose-ration",
        tint: "soft",
      },
      {
        id: "spot-grocery",
        labelEn: "All Grocery",
        labelHi: "पूरा किराना",
        imageKey: "banner-market-fresh",
        to: "/grocery",
        tint: "mint",
      },
    ],
  },
];

type RailItem = {
  slug: string;
  labelEn: string;
  labelHi: string;
  imageKey: string;
  bannerTitleEn: string;
  bannerTitleHi: string;
  bannerSubEn: string;
  bannerSubHi: string;
  productCats?: string[];
  looseCats?: string[];
  morningCats?: string[];
  includeStreet?: boolean;
  seeAllTo: string;
};

export const CATEGORY_RAIL: RailItem[] = [
  {
    slug: "all",
    labelEn: "All",
    labelHi: "सभी",
    imageKey: "banner-market-fresh",
    bannerTitleEn: "Everyday Essentials",
    bannerTitleHi: "रोज़ाना का सारा सामान",
    bannerSubEn: "15-minute delivery · Below MRP staples & 1g+ loose",
    bannerSubHi: "15 मिनट डिलीवरी · MRP से कम व 1g+ खुला राशन",
    productCats: ["atta", "rice-dal", "oils-ghee", "spices", "tea-sugar", "dairy", "snacks"],
    looseCats: ["atta", "rice-dal", "oils-ghee", "spices", "tea-sugar"],
    seeAllTo: "/grocery",
  },
  {
    slug: "vegetables-fruits",
    labelEn: "Vegetables & Fruits",
    labelHi: "सब्ज़ी व फल",
    imageKey: "morning-sabzi-basket",
    bannerTitleEn: "Fresh Morning Harvest",
    bannerTitleHi: "ताज़ा सब्ज़ी व फल",
    bannerSubEn: "Farm-picked veggies, cut fruit bowls & salads",
    bannerSubHi: "सुबह की ताज़ी सब्ज़ी, फ्रूट बाउल व सलाद",
    morningCats: ["veggies", "fruits", "salads"],
    seeAllTo: "/morning-goods",
  },
  {
    slug: "atta-rice-dal",
    labelEn: "Atta, Rice & Dal",
    labelHi: "आटा, चावल व दाल",
    imageKey: "grocery-atta",
    bannerTitleEn: "Staples & Loose Grains",
    bannerTitleHi: "आटा, चावल और दालें",
    bannerSubEn: "Order sealed packs or customize exact weight from 1g+",
    bannerSubHi: "पैक्ड या 1g+ मनचाहा वज़न चुनें",
    productCats: ["atta", "rice-dal"],
    looseCats: ["atta", "rice-dal"],
    seeAllTo: "/grocery",
  },
  {
    slug: "oil-ghee-masala",
    labelEn: "Oil, Ghee & Masala",
    labelHi: "तेल, घी व मसाले",
    imageKey: "grocery-mustard-oil",
    bannerTitleEn: "Pure Cooking Oils & Spices",
    bannerTitleHi: "शुद्ध तेल, घी व मसाले",
    bannerSubEn: "Mustard oil, desi ghee & aromatic Indian spices",
    bannerSubHi: "सरसों तेल, देसी घी व ताज़े मसाले",
    productCats: ["oils-ghee", "spices"],
    looseCats: ["oils-ghee", "spices"],
    seeAllTo: "/grocery",
  },
  {
    slug: "dairy-bread-eggs",
    labelEn: "Dairy & Eggs",
    labelHi: "डेयरी व अंडे",
    imageKey: "morning-milk-bottle",
    bannerTitleEn: "MorningMilk · 8 AM Daily",
    bannerTitleHi: "ताज़ा दूध, दही व अंडे",
    bannerSubEn: "Subscribe for daily 8 AM doorstep delivery or order now",
    bannerSubHi: "रोज़ सुबह 8 बजे डिलीवरी या अभी मंगवाएं",
    productCats: ["dairy"],
    morningCats: ["milk", "curd-paneer", "ghee-butter", "chaach"],
    seeAllTo: "/morning-milk",
  },
  {
    slug: "curd-paneer",
    labelEn: "Curd & Paneer",
    labelHi: "दही व पनीर",
    imageKey: "morning-malai-paneer",
    bannerTitleEn: "Fresh Set Curd & Malai Paneer",
    bannerTitleHi: "ताज़ा दही और मलाई पनीर",
    bannerSubEn: "Zero starch · Chilled daily batch",
    bannerSubHi: "शुद्ध व ताज़ा डेली बैच",
    morningCats: ["curd-paneer", "ghee-butter", "chaach"],
    seeAllTo: "/morning-milk",
  },
  {
    slug: "tea-coffee-sugar",
    labelEn: "Tea & Sugar",
    labelHi: "चाय व चीनी",
    imageKey: "grocery-tea",
    bannerTitleEn: "Morning Brews & Essentials",
    bannerTitleHi: "सुबह की चाय व चीनी",
    bannerSubEn: "Chai patti, loose sugar & everyday pantry basics",
    bannerSubHi: "चाय पत्ती, खुली चीनी व रोज़ का सामान",
    productCats: ["tea-sugar"],
    looseCats: ["tea-sugar"],
    seeAllTo: "/grocery",
  },
  {
    slug: "loose-ration",
    labelEn: "Loose 1g+",
    labelHi: "खुला 1g+",
    imageKey: "grocery-pulses",
    bannerTitleEn: "Custom Weight Loose Ration",
    bannerTitleHi: "1g+ मनचाहा खुला राशन",
    bannerSubEn: "Pick 10g, 50g, 250g, 500g or exact grams you need",
    bannerSubHi: "10g से लेकर 5kg तक अपनी ज़रूरत के हिसाब से",
    looseCats: ["atta", "rice-dal", "oils-ghee", "spices", "tea-sugar"],
    seeAllTo: "/grocery",
  },
  {
    slug: "snacks-namkeen",
    labelEn: "Chips & Namkeen",
    labelHi: "चिप्स व नमकीन",
    imageKey: "grocery-namkeen",
    bannerTitleEn: "Crunchy Munchies & Tea Snacks",
    bannerTitleHi: "कुरकुरे स्नैक्स व नमकीन",
    bannerSubEn: "Delivered fresh in 15 minutes for evening cravings",
    bannerSubHi: "शाम की चाय के साथ 15 मिनट में ताज़ा",
    productCats: ["snacks"],
    seeAllTo: "/grocery",
  },
  {
    slug: "biscuits-bakery",
    labelEn: "Biscuits & Bakery",
    labelHi: "बिस्किट व बेकरी",
    imageKey: "grocery-biscuits",
    bannerTitleEn: "Biscuits & Quick Packs",
    bannerTitleHi: "बिस्किट व बेकरी पैक",
    bannerSubEn: "Combo savings & everyday family packs",
    bannerSubHi: "कॉम्बो ऑफर और फैमिली पैक",
    productCats: ["snacks", "dairy"],
    seeAllTo: "/grocery",
  },
  {
    slug: "fruit-salads",
    labelEn: "Fruits & Salads",
    labelHi: "फ्रूट व सलाद",
    imageKey: "morning-fruit-bowl",
    bannerTitleEn: "Cut Fruit Bowls & Salads",
    bannerTitleHi: "ताज़ा फ्रूट बाउल व सलाद",
    bannerSubEn: "Hygienically cut fresh every morning",
    bannerSubHi: "हर सुबह साफ व ताज़ा तैयार",
    morningCats: ["fruits", "salads"],
    seeAllTo: "/morning-goods",
  },
  {
    slug: "fresh-juices",
    labelEn: "Fresh Juices",
    labelHi: "ताज़ा जूस",
    imageKey: "morning-fresh-juice",
    bannerTitleEn: "Cold-Pressed Morning Juices",
    bannerTitleHi: "ताज़ा कोल्ड-प्रेस्ड जूस",
    bannerSubEn: "No added sugar · Chilled bottles",
    bannerSubHi: "बिना मिलावट · ठंडा और ताज़ा",
    morningCats: ["juices", "fruits"],
    seeAllTo: "/morning-goods",
  },
  {
    slug: "99-store-bites",
    labelEn: "99 Store",
    labelHi: "99 स्टोर",
    imageKey: "street-samosa",
    bannerTitleEn: "Quick Bites Under ₹99",
    bannerTitleHi: "₹99 से कम स्वादिष्ट बाइट्स",
    bannerSubEn: "Hot samosa, golgappe, momos & tikki from nearby stalls",
    bannerSubHi: "गरमा-गरम समोसा, गोलगप्पे, मोमोज व टिक्की",
    includeStreet: true,
    seeAllTo: "/food",
  },
];

export function CategoriesOverviewView() {
  const { t } = useApp();

  return (
    <div className="animate-tab-in space-y-6 pb-8">
      {CATEGORY_SECTIONS.map((section) => (
        <section key={section.id} className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-[17px] font-extrabold tracking-tight text-foreground sm:text-lg">
              {t(section.titleEn, section.titleHi)}
            </h2>
            {section.id === "grocery-kitchen" && (
              <Link
                to="/categories/$slug"
                params={{ slug: "all" }}
                className="text-xs font-bold text-primary hover:underline whitespace-nowrap shrink-0"
              >
                {t("Browse all", "सभी देखें")} →
              </Link>
            )}
          </div>

          <div className="grid grid-cols-4 gap-x-2.5 gap-y-4 sm:gap-x-4 sm:gap-y-5 lg:grid-cols-8">
            {section.tiles.map((tile) => {
              const tintClass = section.spotlight
                ? tile.tint === "amber"
                  ? "bg-amber-soft"
                  : tile.tint === "mint"
                    ? "bg-mint"
                    : "bg-muted/80"
                : "bg-muted/55";

              return (
                <Link
                  key={tile.id}
                  to={tile.to}
                  {...(tile.search ? { search: tile.search } : {})}
                  className="press group flex flex-col items-center text-center"
                >
                  {section.spotlight ? (
                    <div
                      className={`relative aspect-[4/4.6] w-full overflow-hidden rounded-2xl ${tintClass} p-2 flex flex-col justify-between transition-transform duration-200 group-hover:-translate-y-0.5`}
                    >
                      <span className="line-clamp-2 text-left text-[10.5px] font-extrabold leading-tight text-foreground sm:text-[11px]">
                        {t(tile.labelEn, tile.labelHi)}
                      </span>
                      <div className="mt-1 aspect-square w-full overflow-hidden rounded-xl bg-card/85">
                        <img
                          src={img(tile.imageKey)}
                          alt={t(tile.labelEn, tile.labelHi)}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                    </div>
                  ) : (
                    <>
                      <div
                        className={`aspect-square w-full overflow-hidden rounded-2xl ${tintClass} p-1.5 transition-transform duration-200 group-hover:-translate-y-0.5`}
                      >
                        <img
                          src={img(tile.imageKey)}
                          alt={t(tile.labelEn, tile.labelHi)}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="h-full w-full rounded-xl object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                      <span className="mt-1.5 line-clamp-2 text-[11px] font-semibold leading-[1.2] text-foreground/90 sm:text-xs">
                        {t(tile.labelEn, tile.labelHi)}
                      </span>
                    </>
                  )}
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

type SortMode = "default" | "price-asc" | "price-desc" | "discount";

export function CategoryBrowserView({ slug }: { slug: string }) {
  const { t, lang, area } = useApp();
  const { looseCatalog, streetCatalog } = useCms();
  const navigate = useNavigate();
  const { data: products = [] } = useQuery(productsQuery());
  useQuery(categoriesQuery());

  const activeRail = CATEGORY_RAIL.find((r) => r.slug === slug) ?? CATEGORY_RAIL[0]!;
  const rightPaneRef = useRef<HTMLElement | null>(null);

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [onlyLoose, setOnlyLoose] = useState(false);
  const [under99, setUnder99] = useState(false);
  const [sortMode, setSortMode] = useState<SortMode>("default");

  useEffect(() => {
    rightPaneRef.current?.scrollTo({ top: 0 });
  }, [slug]);

  const qLower = searchTerm.trim().toLowerCase();

  const matchedProducts = useMemo<Product[]>(() => {
    if (onlyLoose || activeRail.includeStreet) return [];
    const cats = activeRail.productCats ?? [];
    if (cats.length === 0) return [];
    let list = products.filter((p) => {
      if (!cats.includes(p.category_slug)) return false;
      if (under99 && Number(p.price) > 99) return false;
      if (qLower && !`${p.name} ${p.hindi ?? ""}`.toLowerCase().includes(qLower)) {
        return false;
      }
      return true;
    });
    if (sortMode === "price-asc") {
      list = [...list].sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sortMode === "price-desc") {
      list = [...list].sort((a, b) => Number(b.price) - Number(a.price));
    } else if (sortMode === "discount") {
      list = [...list].sort((a, b) => {
        const dA = a.mrp ? Number(a.mrp) - Number(a.price) : 0;
        const dB = b.mrp ? Number(b.mrp) - Number(b.price) : 0;
        return dB - dA;
      });
    }
    return list;
  }, [products, activeRail, onlyLoose, under99, qLower, sortMode]);

  const matchedLoose = useMemo(() => {
    if (activeRail.includeStreet) return [];
    const cats = activeRail.looseCats ?? [];
    if (cats.length === 0) return [];
    return looseCatalog.filter((l) => {
      if (!cats.includes(l.category)) return false;
      if (under99 && Math.round(l.perKg / 4) > 99) return false;
      if (qLower && !`${l.name} ${l.hindi}`.toLowerCase().includes(qLower)) return false;
      return true;
    });
  }, [looseCatalog, activeRail, under99, qLower]);

  const matchedMorning = useMemo<MorningItem[]>(() => {
    if (onlyLoose || activeRail.includeStreet) return [];
    const cats = activeRail.morningCats ?? [];
    if (cats.length === 0) return [];
    let list = allMorningItems.filter((m) => {
      if (!cats.includes(m.category)) return false;
      if (under99 && m.price > 99) return false;
      if (qLower && !`${m.name} ${m.hindi}`.toLowerCase().includes(qLower)) return false;
      return true;
    });
    if (sortMode === "price-asc") list = [...list].sort((a, b) => a.price - b.price);
    if (sortMode === "price-desc") list = [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [activeRail, onlyLoose, under99, qLower, sortMode]);

  const matchedStreet = useMemo(() => {
    if (!activeRail.includeStreet) return [];
    return streetCatalog.filter((s) => {
      if (under99 && s.price > 99) return false;
      if (qLower && !`${s.name} ${s.hindi}`.toLowerCase().includes(qLower)) return false;
      return true;
    });
  }, [streetCatalog, activeRail, under99, qLower]);

  const totalCount =
    matchedProducts.length + matchedLoose.length + matchedMorning.length + matchedStreet.length;

  const handleShare = async () => {
    try {
      const url = window.location.href;
      if (navigator.share) {
        await navigator.share({ title: t(activeRail.labelEn, activeRail.labelHi), url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success(t("Category link copied", "कैटेगरी लिंक कॉपी हो गया"));
      }
    } catch {
      // User dismissed share sheet
    }
  };

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background">
      {/* Compact Blinkit-style Split-Pane Top Bar */}
      <header className="z-40 shrink-0 border-b border-border/70 bg-background/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-3">
          <Link
            to="/categories"
            aria-label={t("Back to categories", "कैटेगरी पर वापस")}
            className="press grid h-10 w-10 shrink-0 place-items-center rounded-full border border-border/70 bg-card text-foreground shadow-sm"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={2.2} />
          </Link>

          {searchOpen ? (
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                autoFocus
                placeholder={t(
                  `Search in ${activeRail.labelEn}…`,
                  `${activeRail.labelHi} में खोजें…`,
                )}
                className="h-10 w-full rounded-full border border-border bg-card pl-9 pr-9 text-sm font-medium outline-none focus:border-primary"
              />
              <button
                type="button"
                aria-label={t("Close search", "खोज बंद करें")}
                onClick={() => {
                  setSearchTerm("");
                  setSearchOpen(false);
                }}
                className="press absolute right-1.5 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="press flex min-w-0 flex-1 flex-col items-start rounded-full border border-border/70 bg-card px-4 py-1.5 text-left shadow-sm"
            >
              <span className="truncate text-[13.5px] font-extrabold leading-tight text-foreground">
                {t(activeRail.labelEn, activeRail.labelHi)}
              </span>
              <span className="flex w-full items-center gap-1 truncate text-[10.5px] font-medium leading-tight text-muted-foreground">
                <span className="truncate">
                  {t("Delivering to Home:", "होम डिलीवरी:")} {area}, Banda
                </span>
                <ChevronDown className="h-3 w-3 shrink-0" />
              </span>
            </button>
          )}

          {!searchOpen && (
            <button
              type="button"
              aria-label={t("Search category", "खोजें")}
              onClick={() => setSearchOpen(true)}
              className="press grid h-10 w-10 shrink-0 place-items-center rounded-full border border-border/70 bg-card text-foreground shadow-sm"
            >
              <Search className="h-4 w-4" strokeWidth={2.2} />
            </button>
          )}

          <button
            type="button"
            aria-label={t("Share category", "शेयर करें")}
            onClick={() => void handleShare()}
            className="press grid h-10 w-10 shrink-0 place-items-center rounded-full border border-border/70 bg-card text-foreground shadow-sm"
          >
            <Share2 className="h-4 w-4" strokeWidth={2.1} />
          </button>
        </div>
      </header>

      {/* Main Split-Pane Layout: Left Subcategory Rail + Right Product Grid */}
      <div className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 overflow-hidden">
        {/* Left Vertical Subcategory Rail */}
        <aside
          aria-label={t("Subcategories", "उप-श्रेणियां")}
          className="no-scrollbar h-full w-[78px] shrink-0 overflow-y-auto overscroll-contain border-r border-border/60 bg-card/80 pb-24 pt-2 sm:w-[96px] md:pb-6"
        >
          {CATEGORY_RAIL.map((item) => {
            const isActive = item.slug === activeRail.slug;
            return (
              <button
                key={item.slug}
                type="button"
                onClick={() => {
                  setOnlyLoose(false);
                  void navigate({ to: "/categories/$slug", params: { slug: item.slug } });
                }}
                className={`relative flex w-full flex-col items-center gap-1 px-1.5 py-2.5 text-center transition-colors ${
                  isActive ? "bg-mint/55" : "hover:bg-muted/50"
                }`}
              >
                <span
                  className={`h-11 w-11 overflow-hidden rounded-full transition-transform sm:h-12 sm:w-12 ${
                    isActive
                      ? "scale-105 ring-2 ring-primary ring-offset-2 ring-offset-card"
                      : "bg-muted/60"
                  }`}
                >
                  <img
                    src={img(item.imageKey)}
                    alt={t(item.labelEn, item.labelHi)}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </span>
                <span
                  className={`line-clamp-2 text-[10px] leading-[1.2] sm:text-[11px] ${
                    isActive ? "font-extrabold text-primary" : "font-medium text-muted-foreground"
                  }`}
                >
                  {t(item.labelEn, item.labelHi)}
                </span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute right-0 top-3 bottom-3 w-[3px] rounded-l-full bg-primary"
                  />
                )}
              </button>
            );
          })}
        </aside>

        {/* Right Scrollable Main Pane */}
        <section
          ref={rightPaneRef}
          className="h-full min-w-0 flex-1 overflow-y-auto overscroll-contain space-y-3.5 px-3 pb-24 pt-3 sm:px-5 sm:pb-6 sm:pt-4"
        >
          {/* Interactive Filter Controls */}
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() =>
                setSortMode((prev) =>
                  prev === "default"
                    ? "price-asc"
                    : prev === "price-asc"
                      ? "price-desc"
                      : prev === "price-desc"
                        ? "discount"
                        : "default",
                )
              }
              className={`press inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                sortMode !== "default"
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {sortMode === "price-asc"
                ? t("Price: Low → High", "कम दाम पहले")
                : sortMode === "price-desc"
                  ? t("Price: High → Low", "ज्यादा दाम पहले")
                  : sortMode === "discount"
                    ? t("Best Deals", "सबसे बड़ी छूट")
                    : t("Sort", "क्रमबद्ध")}
            </button>

            <button
              type="button"
              onClick={() => setUnder99((v) => !v)}
              className={`press shrink-0 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                under99
                  ? "border-primary bg-primary-soft text-primary"
                  : "border-border bg-card text-foreground"
              }`}
            >
              {t("Under ₹99", "₹99 से कम")}
            </button>

            {activeRail.looseCats && activeRail.looseCats.length > 0 && (
              <button
                type="button"
                onClick={() => setOnlyLoose((v) => !v)}
                className={`press shrink-0 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  onlyLoose
                    ? "border-obsidian bg-obsidian text-amber"
                    : "border-border bg-card text-foreground"
                }`}
              >
                {t("Loose 1g+", "खुला 1g+")}
              </button>
            )}

            <span className="ml-auto shrink-0 text-[11px] font-medium text-muted-foreground tabular-nums whitespace-nowrap">
              {totalCount} {t("items", "आइटम")}
            </span>
          </div>

          {/* Crisp Category Banner */}
          <div className="flex items-center justify-between gap-3 overflow-hidden rounded-2xl bg-gradient-to-r from-mint via-card to-amber-soft/50 px-4 py-3.5 ring-1 ring-border/60">
            <div className="min-w-0">
              <p className="text-[15px] font-extrabold tracking-tight text-foreground sm:text-base">
                {t(activeRail.bannerTitleEn, activeRail.bannerTitleHi)}
              </p>
              <p className="mt-0.5 line-clamp-2 text-[11.5px] font-medium text-muted-foreground">
                {t(activeRail.bannerSubEn, activeRail.bannerSubHi)}
              </p>
            </div>
            <img
              src={img(activeRail.imageKey)}
              alt=""
              referrerPolicy="no-referrer"
              className="h-14 w-14 shrink-0 rounded-xl object-cover shadow-sm sm:h-16 sm:w-16"
            />
          </div>

          {/* Product / Morning / Street Grid */}
          {totalCount === 0 ? (
            <div className="rounded-2xl border border-border/70 bg-card p-8 text-center">
              <p className="text-sm font-bold text-foreground">
                {t("No matching items found", "कोई आइटम नहीं मिला")}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchTerm("");
                  setOnlyLoose(false);
                  setUnder99(false);
                  setSortMode("default");
                }}
                className="press mt-3 rounded-lg bg-primary px-4 py-2 text-xs font-bold text-primary-foreground"
              >
                {t("Reset filters", "फ़िल्टर रीसेट करें")}
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {matchedMorning.length > 0 && (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                  {matchedMorning.map((m) => (
                    <MorningProductCard key={m.id} item={m} />
                  ))}
                </div>
              )}

              {matchedProducts.length > 0 && (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                  {matchedProducts.map((p) => (
                    <ProductCard key={p.id} product={p} similarProducts={matchedProducts} />
                  ))}
                </div>
              )}

              {matchedLoose.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-sm font-extrabold tracking-tight text-foreground">
                      {t("Loose Ration (Custom 1g+)", "खुला राशन (1g+ मनचाहा वज़न)")}
                    </h3>
                    <span className="text-[11px] font-medium text-muted-foreground">
                      {t("Weigh from 1g", "1 ग्राम से")}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                    {matchedLoose.map((item) => (
                      <LooseGroceryCard key={item.id} item={item} />
                    ))}
                  </div>
                </div>
              )}

              {matchedStreet.length > 0 && (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                  {matchedStreet.map((it) => (
                    <div
                      key={it.id}
                      className="flex flex-col overflow-hidden rounded-2xl border border-border/70 bg-card p-2.5"
                    >
                      <div className="aspect-square overflow-hidden rounded-xl bg-muted/50">
                        <img
                          src={img(it.imageKey)}
                          alt={it.name}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <p className="mt-2 line-clamp-2 text-xs font-bold leading-snug text-foreground">
                        {lang === "hi" ? it.hindi : it.name}
                      </p>
                      <p className="mt-0.5 text-[10.5px] font-medium text-muted-foreground">
                        {lang === "hi" ? it.unitHindi : it.unit} · 15 min
                      </p>
                      <div className="mt-auto flex items-center justify-between gap-1.5 pt-2">
                        <span className="text-sm font-black text-foreground tabular-nums">
                          {rupees(it.price)}
                        </span>
                        <div className="w-[74px] shrink-0">
                          <QtyButton
                            size="sm"
                            section="food"
                            item={{
                              id: it.id,
                              name: it.name,
                              hindi: it.hindi,
                              price: it.price,
                              mrp: null,
                              unit: it.unit,
                              imageKey: it.imageKey,
                              kind: "street",
                              minQty: it.minQty,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* See all products pill button (like Blinkit screenshot) */}
          <Link
            to={activeRail.seeAllTo}
            {...(activeRail.seeAllTo === "/food" ? { search: { tab: "all" as const } } : {})}
            className="press flex w-full items-center justify-center gap-1 rounded-xl border border-border bg-card py-3 text-xs font-bold text-foreground shadow-sm hover:bg-muted/60"
          >
            <span>{t("See all products", "सभी प्रोडक्ट देखें")}</span>
            <ChevronRight className="h-4 w-4 text-primary" />
          </Link>
        </section>
      </div>
    </div>
  );
}
