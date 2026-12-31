import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Eye,
  EyeOff,
  LayoutDashboard,
  RotateCcw,
  Scale,
  ShoppingBasket,
  Sliders,
  Trash2,
  Truck,
  UtensilsCrossed,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useApp, rupees } from "@/lib/app-store";
import {
  useCms,
  type CmsFees,
  type HomeSectionId,
  type NavTabId,
  type ServicesTabId,
} from "@/lib/cms-store";
import {
  adminListingsQuery,
  adminProductsQuery,
  allOrdersQuery,
  atmRequestsQuery,
  categoriesQuery,
  demandPostsQuery,
} from "@/lib/queries";
import {
  looseItems as baseLooseItems,
  pros as basePros,
  restaurants as baseRestaurants,
  shops as baseShops,
  stalls as baseStalls,
  streetItems as baseStreetItems,
  type LooseItem,
} from "@/lib/local-data";
import { img } from "@/lib/images";
import { ImagePickerField } from "@/components/app/image-picker";

const STATUSES = ["placed", "packed", "on_the_way", "delivered", "cancelled"];
const DEMAND_STATUSES = ["open", "erikshaw_arranged", "assigned", "completed", "cancelled"];

type AdminTab = "grocery" | "food" | "layout" | "ops";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Full-Control CMS & Admin Dashboard | BandaGo" },
      {
        name: "description",
        content:
          "Manage BandaGo catalogue with photo upload, Food Club, Shops, Workers, Home-to-Profile layout & fees, E-Rickshaw demands and orders.",
      },
      { property: "og:title", content: "Admin Dashboard — BandaGo" },
      {
        property: "og:description",
        content: "Internal CMS & operations dashboard for BandaGo.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Admin,
});

function Admin() {
  const { t, isAdmin, user, authReady } = useApp();
  const qc = useQueryClient();
  const { cms, updateCms, resetCms, isHidden, toggleItemVisibility } = useCms();

  const [tab, setTab] = useState<AdminTab>("grocery");

  const { data: products = [] } = useQuery({ ...adminProductsQuery(), enabled: isAdmin });
  const { data: orders = [] } = useQuery(allOrdersQuery(isAdmin));
  const { data: atm = [] } = useQuery(atmRequestsQuery(isAdmin));
  const { data: categories = [] } = useQuery(categoriesQuery());
  const { data: listings = [] } = useQuery(adminListingsQuery(isAdmin));
  const { data: demands = [] } = useQuery(demandPostsQuery());

  // 1. Add Packaged Product Form (with Image Attachment + Loose 1g+ toggle)
  const [prodForm, setProdForm] = useState({
    name: "",
    hindi: "",
    price: "",
    mrp: "",
    unit: "1 kg",
    category_slug: "",
    image_key: "grocery-atta",
    enableLoose: true,
  });

  // 2. Add Custom Loose Item Form
  const [looseForm, setLooseForm] = useState({
    name: "",
    hindi: "",
    perKg: "",
    mrpPerKg: "",
    defaultGrams: "500",
    minGrams: "1",
    category: "rice-dal" as LooseItem["category"],
    imageKey: "grocery-pulses",
  });

  // 3. Add Quick Bite (99 Store)
  const [biteForm, setBiteForm] = useState({
    name: "",
    hindi: "",
    price: "30",
    unit: "1 plate",
    unitHindi: "1 प्लेट",
    minQty: "2",
    desc: "",
    imageKey: "street-tikki",
  });

  // 4. Add Famous Stall
  const [stallForm, setStallForm] = useState({
    name: "",
    vendor: "",
    location: "Chowk Bazaar, Banda",
    price: "40",
    eta: "20-25 min",
    imageKey: "street-samosa",
  });

  // 5. Add Restaurant
  const [restForm, setRestForm] = useState({
    name: "",
    cuisine: "North Indian • Thali",
    location: "Civil Lines, Banda",
    eta: "30-40 min",
    pureVeg: true,
    dishName: "Special Thali",
    dishPrice: "160",
    imageKey: "restaurant-anand",
  });

  // 6. Add Local Shop
  const [shopForm, setShopForm] = useState({
    name: "",
    tags: "General • Cosmetics • Daily Needs",
    location: "Station Road, Banda",
    eta: "25",
    imageKey: "shop-general",
  });

  // 7. Add Worker
  const [proForm, setProForm] = useState({
    name: "",
    trade: "electrician",
    location: "Civil Lines, Banda",
    experience: "5 yrs exp",
    quote: "Verified local technician.",
    imageKey: "worker-electrician",
  });

  if (authReady && (!user || !isAdmin)) {
    return (
      <div className="rounded-2xl bg-card p-6 text-center shadow-card">
        <p className="text-sm font-bold">{t("Admins only", "सिर्फ एडमिन के लिए")}</p>
        <Link
          to="/"
          className="press mt-3 inline-flex rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground"
        >
          {t("Go home", "होम जाएं")}
        </Link>
      </div>
    );
  }

  const addProduct = async () => {
    if (!prodForm.name || !prodForm.price || !prodForm.category_slug) {
      toast.error(t("Name, price and category are required", "नाम, कीमत और कैटेगरी ज़रूरी है"));
      return;
    }
    const { data, error } = await supabase
      .from("products")
      .insert({
        name: prodForm.name,
        hindi: prodForm.hindi || null,
        price: Number(prodForm.price),
        mrp: prodForm.mrp ? Number(prodForm.mrp) : null,
        unit: prodForm.unit,
        category_slug: prodForm.category_slug,
        image_key: prodForm.image_key,
      })
      .select("id")
      .single();
    if (error) {
      toast.error(error.message);
      return;
    }
    if (prodForm.enableLoose && data?.id) {
      updateCms((prev) => ({
        ...prev,
        looseProductIds: [...new Set([...prev.looseProductIds, data.id])],
      }));
    }
    setProdForm({
      ...prodForm,
      name: "",
      hindi: "",
      price: "",
      mrp: "",
    });
    void qc.invalidateQueries({ queryKey: ["admin-products"] });
    void qc.invalidateQueries({ queryKey: ["products"] });
    toast.success(t("Product added with image!", "प्रोडक्ट फोटो के साथ जुड़ गया!"));
  };

  const toggleProductActive = async (id: string, active: boolean) => {
    const { error } = await supabase.from("products").update({ active: !active }).eq("id", id);
    if (error) toast.error(error.message);
    else {
      void qc.invalidateQueries({ queryKey: ["admin-products"] });
      void qc.invalidateQueries({ queryKey: ["products"] });
    }
  };

  const toggleProductLoose = (id: string) => {
    updateCms((prev) => {
      const exists = prev.looseProductIds.includes(id);
      return {
        ...prev,
        looseProductIds: exists
          ? prev.looseProductIds.filter((x) => x !== id)
          : [...prev.looseProductIds, id],
      };
    });
  };

  const addCustomLoose = () => {
    if (!looseForm.name.trim() || !looseForm.perKg) {
      toast.error(t("Enter item name and per-kg rate", "आइटम का नाम और प्रति किलो रेट डालें"));
      return;
    }
    const item: LooseItem = {
      id: `custom-loose-${Date.now()}`,
      name: looseForm.name.trim(),
      hindi: looseForm.hindi.trim() || looseForm.name.trim(),
      perKg: Math.max(1, Number(looseForm.perKg)),
      ...(looseForm.mrpPerKg ? { mrpPerKg: Number(looseForm.mrpPerKg) } : {}),
      imageKey: looseForm.imageKey,
      defaultGrams: Math.max(1, Number(looseForm.defaultGrams) || 500),
      minGrams: Math.max(1, Number(looseForm.minGrams) || 1),
      maxGrams: 10000,
      stepGrams: 100,
      category: looseForm.category,
    };
    updateCms((prev) => ({
      ...prev,
      customLoose: [item, ...prev.customLoose],
    }));
    setLooseForm({ ...looseForm, name: "", hindi: "", perKg: "", mrpPerKg: "" });
    toast.success(t("Loose item published to Market!", "खुला आइटम बाज़ार में लाइव हो गया!"));
  };

  const addCustomBite = () => {
    if (!biteForm.name.trim() || !biteForm.price) {
      toast.error(t("Enter snack name and price", "स्नैक का नाम और कीमत डालें"));
      return;
    }
    const id = `custom-sf-${Date.now()}`;
    updateCms((prev) => ({
      ...prev,
      customStreetItems: [
        {
          id,
          name: biteForm.name.trim(),
          hindi: biteForm.hindi.trim() || biteForm.name.trim(),
          price: Number(biteForm.price),
          unit: biteForm.unit,
          unitHindi: biteForm.unitHindi,
          minQty: Math.max(1, Number(biteForm.minQty) || 2),
          imageKey: biteForm.imageKey,
          desc: biteForm.desc.trim() || "Freshly prepared Banda street specialty.",
        },
        ...prev.customStreetItems,
      ],
    }));
    setBiteForm({ ...biteForm, name: "", hindi: "", desc: "" });
    toast.success(t("Added to 99 Store Quick Bites!", "99 स्टोर क्विक बाइट्स में जुड़ गया!"));
  };

  const addCustomStall = () => {
    if (!stallForm.name.trim() || !stallForm.vendor.trim()) {
      toast.error(t("Enter stall name & vendor", "स्टॉल और विक्रेता का नाम लिखें"));
      return;
    }
    const id = `custom-stall-${Date.now()}`;
    updateCms((prev) => ({
      ...prev,
      customStalls: [
        {
          id,
          name: stallForm.name.trim(),
          nameHindi: stallForm.name.trim(),
          vendor: stallForm.vendor.trim(),
          vendorHindi: stallForm.vendor.trim(),
          location: stallForm.location.trim(),
          locationHindi: stallForm.location.trim(),
          rating: 4.8,
          price: Number(stallForm.price) || 40,
          imageKey: stallForm.imageKey,
          model: "pickup",
          eta: stallForm.eta,
        },
        ...prev.customStalls,
      ],
    }));
    setStallForm({ ...stallForm, name: "", vendor: "" });
    toast.success(t("Famous Stall added!", "मशहूर स्टॉल जुड़ गया!"));
  };

  const addCustomRestaurant = () => {
    if (!restForm.name.trim()) {
      toast.error(t("Enter restaurant name", "रेस्टोरेंट का नाम लिखें"));
      return;
    }
    const id = `custom-rest-${Date.now()}`;
    updateCms((prev) => ({
      ...prev,
      customRestaurants: [
        {
          id,
          name: restForm.name.trim(),
          nameHindi: restForm.name.trim(),
          cuisine: restForm.cuisine.trim(),
          cuisineHindi: restForm.cuisine.trim(),
          location: restForm.location.trim(),
          locationHindi: restForm.location.trim(),
          rating: 4.7,
          eta: restForm.eta,
          imageKey: restForm.imageKey,
          pureVeg: restForm.pureVeg,
          menu: [
            {
              id: `${id}-dish-1`,
              name: restForm.dishName.trim() || "Signature Dish",
              hindi: restForm.dishName.trim() || "स्पेशल डिश",
              price: Number(restForm.dishPrice) || 160,
              veg: restForm.pureVeg,
              desc: "Freshly cooked in Banda.",
              imageKey: restForm.imageKey,
              bestseller: true,
            },
          ],
        },
        ...prev.customRestaurants,
      ],
    }));
    setRestForm({ ...restForm, name: "" });
    toast.success(t("Restaurant added to Food Club!", "रेस्टोरेंट फूड क्लब में जुड़ गया!"));
  };

  const addCustomShop = () => {
    if (!shopForm.name.trim()) {
      toast.error(t("Enter shop name", "दुकान का नाम लिखें"));
      return;
    }
    const id = `custom-shop-${Date.now()}`;
    updateCms((prev) => ({
      ...prev,
      customShops: [
        {
          id,
          name: shopForm.name.trim(),
          nameHindi: shopForm.name.trim(),
          location: shopForm.location.trim(),
          locationHindi: shopForm.location.trim(),
          tags: shopForm.tags.trim(),
          tagsHindi: shopForm.tags.trim(),
          imageKey: shopForm.imageKey,
          rating: 4.7,
          eta: Number(shopForm.eta) || 25,
        },
        ...prev.customShops,
      ],
    }));
    setShopForm({ ...shopForm, name: "" });
    toast.success(t("Local Shop added to Market!", "लोकल दुकान बाज़ार में जुड़ गई!"));
  };

  const addCustomPro = () => {
    if (!proForm.name.trim()) {
      toast.error(t("Enter worker name", "मिस्त्री का नाम लिखें"));
      return;
    }
    const id = `custom-pro-${Date.now()}`;
    updateCms((prev) => ({
      ...prev,
      customPros: [
        {
          id,
          name: proForm.name.trim(),
          trade: proForm.trade,
          location: proForm.location.trim(),
          rating: 4.8,
          jobs: 120,
          imageKey: proForm.imageKey,
          experience: proForm.experience.trim(),
          distanceKm: 1.5,
          reelQuote: proForm.quote.trim(),
        },
        ...prev.customPros,
      ],
    }));
    setProForm({ ...proForm, name: "" });
    toast.success(t("Worker added to Services!", "मिस्त्री सर्विसेज़ में जुड़ गया!"));
  };

  const setStatus = async (id: string, status: string) => {
    const { error } = await supabase.from("orders").update({ status }).eq("id", id);
    if (error) toast.error(error.message);
    else {
      void qc.invalidateQueries({ queryKey: ["all-orders"] });
      toast.success(t("Order updated", "ऑर्डर अपडेट हुआ"));
    }
  };

  const setDemandStatus = async (id: string, status: string) => {
    const { error } = await supabase.from("demand_posts").update({ status }).eq("id", id);
    if (error) toast.error(error.message);
    else {
      void qc.invalidateQueries({ queryKey: ["demand-posts"] });
      void qc.invalidateQueries({ queryKey: ["my-demand-posts"] });
      toast.success(t("Demand status updated!", "डिमांड स्टेटस अपडेट हुआ!"));
    }
  };

  const sendToDelivery = async (order: {
    id: string;
    area: string | null;
    address: string | null;
    delivery_fee: number | null;
  }) => {
    const { error } = await supabase.from("delivery_jobs").insert({
      order_id: order.id,
      area: order.area,
      address: order.address,
      payout: Number(order.delivery_fee ?? 0) || 20,
      status: "available",
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(t("Job posted for riders", "राइडर्स के लिए काम डाल दिया"));
  };

  const setAtmStatus = async (id: string, status: string) => {
    const { error } = await supabase.from("mini_atm_requests").update({ status }).eq("id", id);
    if (error) toast.error(error.message);
    else void qc.invalidateQueries({ queryKey: ["atm-requests"] });
  };

  const setListingStatus = async (id: string, status: string) => {
    const { error } = await supabase.from("service_listings").update({ status }).eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    void qc.invalidateQueries({ queryKey: ["admin-listings"] });
    void qc.invalidateQueries({ queryKey: ["listings"] });
    toast.success(t("Listing status updated", "लिस्टिंग का स्टेटस अपडेट हुआ"));
  };

  const updateFee = (key: keyof CmsFees, val: string) => {
    const num = Math.max(0, Number(val) || 0);
    updateCms((prev) => ({
      ...prev,
      fees: { ...prev.fees, [key]: num },
    }));
  };

  const revenue = orders.reduce((s, o) => s + Number(o.total), 0);
  const allLooseList = [...cms.customLoose, ...baseLooseItems];
  const allStreetList = [...cms.customStreetItems, ...baseStreetItems];
  const allStallList = [...cms.customStalls, ...baseStalls];
  const allRestList = [...cms.customRestaurants, ...baseRestaurants];
  const allShopList = [...cms.customShops, ...baseShops];
  const allProList = [...cms.customPros, ...basePros];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="flex items-center gap-2 text-lg font-black">
            <LayoutDashboard className="h-5 w-5 text-primary" />
            {t("Admin Super-CMS", "एडमिन सुपर-CMS कंट्रोल")}
          </h1>
          <p className="text-xs text-muted-foreground">
            {t(
              "Full control from Home to Profile — upload photos, add items, toggle sections & manage live ops.",
              "होम से प्रोफ़ाइल तक पूरा नियंत्रण — फोटो अपलोड करें, आइटम जोड़ें, सेक्शन बदलें व ऑर्डर संभालें।",
            )}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2">
        <Stat label={t("Orders", "ऑर्डर")} value={String(orders.length)} />
        <Stat label={t("Revenue", "आमदनी")} value={rupees(revenue)} />
        <Stat
          label={t("Products", "प्रोडक्ट")}
          value={String(products.length + allLooseList.length)}
        />
        <Stat label={t("Demands", "डिमांड")} value={String(demands.length)} />
      </div>

      {/* CMS Tab Switcher */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
        {(
          [
            {
              id: "grocery" as AdminTab,
              icon: ShoppingBasket,
              label: t("Grocery & Loose", "किराना व खुला सामान"),
            },
            {
              id: "food" as AdminTab,
              icon: UtensilsCrossed,
              label: t("Food, Shops & Pros", "फूड, दुकानें व मिस्त्री"),
            },
            {
              id: "layout" as AdminTab,
              icon: Sliders,
              label: t("Layout, Tabs & Fees", "होम-प्रोफ़ाइल व फीस"),
            },
            {
              id: "ops" as AdminTab,
              icon: Truck,
              label: t("Orders & E-Rickshaw", "ऑर्डर व ई-रिक्शा"),
            },
          ] as const
        ).map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`press flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold transition-all ${
              tab === id
                ? "bg-primary text-primary-foreground shadow-[var(--shadow-float)]"
                : "border border-border bg-card text-muted-foreground shadow-card"
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: GROCERY & LOOSE */}
      {tab === "grocery" && (
        <div className="animate-tab-in space-y-4">
          {/* Add Packaged Grocery (Supabase + Photo Upload + Loose Toggle) */}
          <div className="rounded-2xl bg-card p-4 shadow-card space-y-2.5">
            <p className="text-sm font-extrabold">
              {t("Add Packaged Grocery (with Photo)", "नया पैक्ड किराना जोड़ें (फोटो सहित)")}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <input
                value={prodForm.name}
                onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                placeholder="Product Name"
                className="h-10 rounded-xl bg-muted px-3 text-sm outline-none"
              />
              <input
                value={prodForm.hindi}
                onChange={(e) => setProdForm({ ...prodForm, hindi: e.target.value })}
                placeholder="हिंदी नाम"
                className="h-10 rounded-xl bg-muted px-3 text-sm outline-none"
              />
              <input
                value={prodForm.price}
                onChange={(e) => setProdForm({ ...prodForm, price: e.target.value })}
                placeholder="Price ₹"
                inputMode="numeric"
                className="h-10 rounded-xl bg-muted px-3 text-sm outline-none"
              />
              <input
                value={prodForm.mrp}
                onChange={(e) => setProdForm({ ...prodForm, mrp: e.target.value })}
                placeholder="MRP ₹"
                inputMode="numeric"
                className="h-10 rounded-xl bg-muted px-3 text-sm outline-none"
              />
              <input
                value={prodForm.unit}
                onChange={(e) => setProdForm({ ...prodForm, unit: e.target.value })}
                placeholder="Unit (e.g. 1 kg, 500 g)"
                className="h-10 rounded-xl bg-muted px-3 text-sm outline-none"
              />
              <select
                value={prodForm.category_slug}
                onChange={(e) => setProdForm({ ...prodForm, category_slug: e.target.value })}
                className="h-10 rounded-xl bg-muted px-3 text-sm outline-none"
              >
                <option value="">{t("Category", "कैटेगरी")}</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <ImagePickerField
              value={prodForm.image_key}
              onChange={(val) => setProdForm({ ...prodForm, image_key: val })}
              label={t("Attach Product Photo", "प्रोडक्ट की फोटो चुनें / अपलोड करें")}
            />

            <label className="flex cursor-pointer items-center gap-2 rounded-xl bg-muted/60 px-3 py-2 text-xs font-bold">
              <input
                type="checkbox"
                checked={prodForm.enableLoose}
                onChange={(e) => setProdForm({ ...prodForm, enableLoose: e.target.checked })}
                className="h-4 w-4 accent-primary"
              />
              {t(
                "Allow buyers to also buy this item Loose starting 1g+",
                "ग्राहक इसे 1 ग्राम+ खुले वज़न में भी खरीद सकें",
              )}
            </label>

            <button
              type="button"
              onClick={() => void addProduct()}
              className="press w-full rounded-xl bg-primary py-2.5 text-sm font-extrabold text-primary-foreground"
            >
              {t("Publish Product", "प्रोडक्ट लाइव करें")}
            </button>
          </div>

          {/* Add Custom Loose Item */}
          <div className="rounded-2xl bg-card p-4 shadow-card space-y-2.5">
            <p className="flex items-center gap-1.5 text-sm font-extrabold">
              <Scale className="h-4 w-4 text-primary" />
              {t("Add Open / Loose Staple (1g+ Enabled)", "नया खुला सामान जोड़ें (1g+ समर्थित)")}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <input
                value={looseForm.name}
                onChange={(e) => setLooseForm({ ...looseForm, name: e.target.value })}
                placeholder="Item Name (e.g. Moong Dal)"
                className="h-10 rounded-xl bg-muted px-3 text-sm outline-none"
              />
              <input
                value={looseForm.hindi}
                onChange={(e) => setLooseForm({ ...looseForm, hindi: e.target.value })}
                placeholder="हिंदी नाम"
                className="h-10 rounded-xl bg-muted px-3 text-sm outline-none"
              />
              <input
                value={looseForm.perKg}
                onChange={(e) => setLooseForm({ ...looseForm, perKg: e.target.value })}
                placeholder="Rate ₹ per kg"
                inputMode="numeric"
                className="h-10 rounded-xl bg-muted px-3 text-sm outline-none"
              />
              <input
                value={looseForm.mrpPerKg}
                onChange={(e) => setLooseForm({ ...looseForm, mrpPerKg: e.target.value })}
                placeholder="MRP ₹ per kg"
                inputMode="numeric"
                className="h-10 rounded-xl bg-muted px-3 text-sm outline-none"
              />
              <select
                value={looseForm.category}
                onChange={(e) =>
                  setLooseForm({
                    ...looseForm,
                    category: e.target.value as LooseItem["category"],
                  })
                }
                className="h-10 rounded-xl bg-muted px-3 text-sm outline-none"
              >
                <option value="rice-dal">Rice & Dals</option>
                <option value="atta">Atta & Flours</option>
                <option value="oils-ghee">Oils & Ghee</option>
                <option value="tea-sugar">Tea & Sugar</option>
                <option value="spices">Spices</option>
              </select>
              <input
                value={looseForm.minGrams}
                onChange={(e) => setLooseForm({ ...looseForm, minGrams: e.target.value })}
                placeholder="Min grams (default 1)"
                inputMode="numeric"
                className="h-10 rounded-xl bg-muted px-3 text-sm outline-none"
              />
            </div>

            <ImagePickerField
              value={looseForm.imageKey}
              onChange={(val) => setLooseForm({ ...looseForm, imageKey: val })}
            />

            <button
              type="button"
              onClick={addCustomLoose}
              className="press w-full rounded-xl bg-primary py-2.5 text-sm font-extrabold text-primary-foreground"
            >
              {t("Add Loose Item", "खुला आइटम जोड़ें")}
            </button>
          </div>

          {/* Manage Loose Staples Visibility */}
          <div className="rounded-2xl bg-card p-4 shadow-card">
            <p className="mb-2 text-sm font-extrabold">
              {t("Manage Loose Staples", "खुले सामान कंट्रोल करें")} ({allLooseList.length})
            </p>
            <div className="max-h-72 space-y-1.5 overflow-y-auto">
              {allLooseList.map((item) => {
                const hidden = isHidden(item.id);
                const isCustom = item.id.startsWith("custom-");
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 border-b border-border py-1.5 last:border-0"
                  >
                    <img
                      src={img(item.imageKey)}
                      alt=""
                      className="h-8 w-8 rounded-lg object-cover"
                    />
                    <span className="min-w-0 flex-1 truncate text-xs font-semibold">
                      {item.name} · {rupees(item.perKg)}/kg
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleItemVisibility(item.id)}
                      className={`press rounded-lg px-2 py-1 text-[10px] font-bold ${
                        !hidden
                          ? "bg-primary-soft text-accent-foreground"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {!hidden ? t("Live", "लाइव") : t("Hidden", "छुपा")}
                    </button>
                    {isCustom && (
                      <button
                        type="button"
                        onClick={() =>
                          updateCms((prev) => ({
                            ...prev,
                            customLoose: prev.customLoose.filter((x) => x.id !== item.id),
                          }))
                        }
                        className="p-1 text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Manage Packaged Catalogue */}
          <div className="rounded-2xl bg-card p-4 shadow-card">
            <p className="mb-2 text-sm font-extrabold">
              {t("Packaged Grocery Catalogue", "पैक्ड किराना कैटलॉग")} ({products.length})
            </p>
            <div className="max-h-72 space-y-1.5 overflow-y-auto">
              {products.map((p) => {
                const isLooseEnabled = cms.looseProductIds.includes(p.id);
                return (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-2 border-b border-border py-1.5 last:border-0"
                  >
                    <img
                      src={img(p.image_key)}
                      alt=""
                      className="h-8 w-8 rounded-lg object-cover"
                    />
                    <span className="min-w-0 flex-1 truncate text-xs font-semibold">
                      {p.name} · {rupees(Number(p.price))}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleProductLoose(p.id)}
                      className={`press rounded-lg px-2 py-1 text-[10px] font-bold ${
                        isLooseEnabled
                          ? "bg-amber-soft text-amber-foreground"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {isLooseEnabled ? "1g+ On" : "Loose Off"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void toggleProductActive(p.id, p.active)}
                      className={`press rounded-lg px-2 py-1 text-[10px] font-bold ${
                        p.active
                          ? "bg-primary-soft text-accent-foreground"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {p.active ? t("Live", "लाइव") : t("Hidden", "छुपा")}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: FOOD, SHOPS & WORKERS */}
      {tab === "food" && (
        <div className="animate-tab-in space-y-4">
          {/* Add 99 Store Quick Bite */}
          <div className="rounded-2xl bg-card p-4 shadow-card space-y-2.5">
            <p className="text-sm font-extrabold">
              {t("Add 99 Store Quick Bite", "99 स्टोर में नया स्नैक जोड़ें")}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <input
                value={biteForm.name}
                onChange={(e) => setBiteForm({ ...biteForm, name: e.target.value })}
                placeholder="Dish Name (e.g. Dahi Bhalla)"
                className="h-10 rounded-xl bg-muted px-3 text-sm outline-none"
              />
              <input
                value={biteForm.hindi}
                onChange={(e) => setBiteForm({ ...biteForm, hindi: e.target.value })}
                placeholder="हिंदी नाम"
                className="h-10 rounded-xl bg-muted px-3 text-sm outline-none"
              />
              <input
                value={biteForm.price}
                onChange={(e) => setBiteForm({ ...biteForm, price: e.target.value })}
                placeholder="Price ₹"
                inputMode="numeric"
                className="h-10 rounded-xl bg-muted px-3 text-sm outline-none"
              />
              <input
                value={biteForm.unit}
                onChange={(e) => setBiteForm({ ...biteForm, unit: e.target.value })}
                placeholder="Unit (e.g. 1 plate · 6 pcs)"
                className="h-10 rounded-xl bg-muted px-3 text-sm outline-none"
              />
            </div>
            <ImagePickerField
              value={biteForm.imageKey}
              onChange={(val) => setBiteForm({ ...biteForm, imageKey: val })}
            />
            <button
              type="button"
              onClick={addCustomBite}
              className="press w-full rounded-xl bg-amber py-2.5 text-sm font-extrabold text-amber-foreground"
            >
              {t("Add to 99 Store", "99 स्टोर में जोड़ें")}
            </button>

            <VisibilityList
              title={t("Manage 99 Store Bites", "99 स्टोर आइटम")}
              items={allStreetList.map((i) => ({
                id: i.id,
                label: `${i.name} · ${rupees(i.price)}`,
                imageKey: i.imageKey,
              }))}
              isHidden={isHidden}
              onToggle={toggleItemVisibility}
            />
          </div>

          {/* Add Famous Stall */}
          <div className="rounded-2xl bg-card p-4 shadow-card space-y-2.5">
            <p className="text-sm font-extrabold">
              {t("Add Famous Banda Stall", "मशहूर ठेला / स्टॉल जोड़ें")}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <input
                value={stallForm.name}
                onChange={(e) => setStallForm({ ...stallForm, name: e.target.value })}
                placeholder="Stall Speciality Name"
                className="h-10 rounded-xl bg-muted px-3 text-sm outline-none"
              />
              <input
                value={stallForm.vendor}
                onChange={(e) => setStallForm({ ...stallForm, vendor: e.target.value })}
                placeholder="Vendor Name"
                className="h-10 rounded-xl bg-muted px-3 text-sm outline-none"
              />
              <input
                value={stallForm.location}
                onChange={(e) => setStallForm({ ...stallForm, location: e.target.value })}
                placeholder="Location in Banda"
                className="h-10 rounded-xl bg-muted px-3 text-sm outline-none"
              />
              <input
                value={stallForm.price}
                onChange={(e) => setStallForm({ ...stallForm, price: e.target.value })}
                placeholder="Starting Price ₹"
                inputMode="numeric"
                className="h-10 rounded-xl bg-muted px-3 text-sm outline-none"
              />
            </div>
            <ImagePickerField
              value={stallForm.imageKey}
              onChange={(val) => setStallForm({ ...stallForm, imageKey: val })}
            />
            <button
              type="button"
              onClick={addCustomStall}
              className="press w-full rounded-xl bg-primary py-2.5 text-sm font-extrabold text-primary-foreground"
            >
              {t("Publish Famous Stall", "मशहूर स्टॉल लाइव करें")}
            </button>
            <VisibilityList
              title={t("Manage Famous Stalls", "मशहूर स्टॉल")}
              items={allStallList.map((s) => ({
                id: s.id,
                label: `${s.name} (${s.vendor})`,
                imageKey: s.imageKey,
              }))}
              isHidden={isHidden}
              onToggle={toggleItemVisibility}
            />
          </div>

          {/* Add Restaurant */}
          <div className="rounded-2xl bg-card p-4 shadow-card space-y-2.5">
            <p className="text-sm font-extrabold">{t("Add Restaurant", "रेस्टोरेंट जोड़ें")}</p>
            <div className="grid grid-cols-2 gap-2">
              <input
                value={restForm.name}
                onChange={(e) => setRestForm({ ...restForm, name: e.target.value })}
                placeholder="Restaurant Name"
                className="h-10 rounded-xl bg-muted px-3 text-sm outline-none"
              />
              <input
                value={restForm.cuisine}
                onChange={(e) => setRestForm({ ...restForm, cuisine: e.target.value })}
                placeholder="Cuisine (e.g. North Indian)"
                className="h-10 rounded-xl bg-muted px-3 text-sm outline-none"
              />
              <input
                value={restForm.dishName}
                onChange={(e) => setRestForm({ ...restForm, dishName: e.target.value })}
                placeholder="Signature Dish Name"
                className="h-10 rounded-xl bg-muted px-3 text-sm outline-none"
              />
              <input
                value={restForm.dishPrice}
                onChange={(e) => setRestForm({ ...restForm, dishPrice: e.target.value })}
                placeholder="Dish Price ₹"
                inputMode="numeric"
                className="h-10 rounded-xl bg-muted px-3 text-sm outline-none"
              />
            </div>
            <ImagePickerField
              value={restForm.imageKey}
              onChange={(val) => setRestForm({ ...restForm, imageKey: val })}
            />
            <button
              type="button"
              onClick={addCustomRestaurant}
              className="press w-full rounded-xl bg-primary py-2.5 text-sm font-extrabold text-primary-foreground"
            >
              {t("Add Restaurant", "रेस्टोरेंट जोड़ें")}
            </button>
            <VisibilityList
              title={t("Manage Restaurants", "रेस्टोरेंट")}
              items={allRestList.map((r) => ({
                id: r.id,
                label: r.name,
                imageKey: r.imageKey,
              }))}
              isHidden={isHidden}
              onToggle={toggleItemVisibility}
            />
          </div>

          {/* Add Local Shop & Workers */}
          <div className="rounded-2xl bg-card p-4 shadow-card space-y-2.5">
            <p className="text-sm font-extrabold">
              {t("Add Local Shop & Workers", "लोकल दुकान और मिस्त्री जोड़ें")}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <input
                value={shopForm.name}
                onChange={(e) => setShopForm({ ...shopForm, name: e.target.value })}
                placeholder="Shop Name"
                className="h-10 rounded-xl bg-muted px-3 text-sm outline-none"
              />
              <input
                value={shopForm.tags}
                onChange={(e) => setShopForm({ ...shopForm, tags: e.target.value })}
                placeholder="Tags (Cosmetics, Stationery…)"
                className="h-10 rounded-xl bg-muted px-3 text-sm outline-none"
              />
            </div>
            <ImagePickerField
              value={shopForm.imageKey}
              onChange={(val) => setShopForm({ ...shopForm, imageKey: val })}
              label={t("Shop Cover Image", "दुकान की फोटो")}
            />
            <button
              type="button"
              onClick={addCustomShop}
              className="press w-full rounded-xl border border-primary py-2 text-xs font-extrabold text-primary"
            >
              {t("Add Local Shop", "लोकल दुकान जोड़ें")}
            </button>

            <VisibilityList
              title={t("Manage Local Shops", "लोकल दुकानें")}
              items={allShopList.map((s) => ({
                id: s.id,
                label: s.name,
                imageKey: s.imageKey,
              }))}
              isHidden={isHidden}
              onToggle={toggleItemVisibility}
            />

            <div className="border-t border-border pt-3 space-y-2">
              <p className="text-xs font-extrabold">
                {t("Add Verified Worker / Mistri", "नया मिस्त्री जोड़ें")}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={proForm.name}
                  onChange={(e) => setProForm({ ...proForm, name: e.target.value })}
                  placeholder="Worker Name"
                  className="h-10 rounded-xl bg-muted px-3 text-sm outline-none"
                />
                <select
                  value={proForm.trade}
                  onChange={(e) => setProForm({ ...proForm, trade: e.target.value })}
                  className="h-10 rounded-xl bg-muted px-3 text-sm outline-none"
                >
                  <option value="electrician">Electrician</option>
                  <option value="plumber">Plumber</option>
                  <option value="bike">Bike Mechanic</option>
                  <option value="carpenter">Carpenter</option>
                </select>
              </div>
              <ImagePickerField
                value={proForm.imageKey}
                onChange={(val) => setProForm({ ...proForm, imageKey: val })}
                label={t("Worker Photo", "मिस्त्री की फोटो")}
              />
              <button
                type="button"
                onClick={addCustomPro}
                className="press w-full rounded-xl border border-primary py-2 text-xs font-extrabold text-primary"
              >
                {t("Add Worker", "मिस्त्री जोड़ें")}
              </button>
              <VisibilityList
                title={t("Manage Workers", "मिस्त्री लिस्ट")}
                items={allProList.map((p) => ({
                  id: p.id,
                  label: `${p.name} (${p.trade})`,
                  imageKey: p.imageKey,
                }))}
                isHidden={isHidden}
                onToggle={toggleItemVisibility}
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: LAYOUT, HOME-TO-PROFILE VISIBILITY & LIVE FEES */}
      {tab === "layout" && (
        <div className="animate-tab-in space-y-4">
          {/* Hero Banner & Top Announcement */}
          <div className="rounded-2xl bg-card p-4 shadow-card space-y-2.5">
            <p className="text-sm font-extrabold">
              {t("Home Hero & Announcement Banner", "होम हीरो बैनर और टॉप सूचना")}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <input
                value={cms.hero.titleEn}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    hero: { ...prev.hero, titleEn: e.target.value },
                  }))
                }
                placeholder="Headline (EN)"
                className="h-10 rounded-xl bg-muted px-3 text-xs outline-none"
              />
              <input
                value={cms.hero.titleHi}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    hero: { ...prev.hero, titleHi: e.target.value },
                  }))
                }
                placeholder="Headline (HI)"
                className="h-10 rounded-xl bg-muted px-3 text-xs outline-none"
              />
              <input
                value={cms.hero.highlightEn}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    hero: { ...prev.hero, highlightEn: e.target.value },
                  }))
                }
                placeholder="Highlight (EN)"
                className="h-10 rounded-xl bg-muted px-3 text-xs outline-none"
              />
              <input
                value={cms.hero.highlightHi}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    hero: { ...prev.hero, highlightHi: e.target.value },
                  }))
                }
                placeholder="Highlight (HI)"
                className="h-10 rounded-xl bg-muted px-3 text-xs outline-none"
              />
              <input
                value={cms.hero.announcementEn}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    hero: { ...prev.hero, announcementEn: e.target.value },
                  }))
                }
                placeholder="Top Announcement Strip (EN)"
                className="h-10 rounded-xl bg-muted px-3 text-xs outline-none"
              />
              <input
                value={cms.hero.announcementHi}
                onChange={(e) =>
                  updateCms((prev) => ({
                    ...prev,
                    hero: { ...prev.hero, announcementHi: e.target.value },
                  }))
                }
                placeholder="टॉप सूचना पट्टी (HI)"
                className="h-10 rounded-xl bg-muted px-3 text-xs outline-none"
              />
            </div>
            <ImagePickerField
              value={cms.hero.imageKey}
              onChange={(val) =>
                updateCms((prev) => ({
                  ...prev,
                  hero: { ...prev.hero, imageKey: val },
                }))
              }
              label={t("Hero Banner Photo", "हीरो बैनर फोटो")}
            />
          </div>

          {/* Bottom Nav Tabs Control (Home -> Profile) */}
          <div className="rounded-2xl bg-card p-4 shadow-card space-y-2">
            <p className="text-sm font-extrabold">
              {t("Main App Tabs (Home → Profile)", "मुख्य ऐप टैब (होम → प्रोफ़ाइल)")}
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {(["food", "market", "services", "orders", "profile"] as NavTabId[]).map((id) => (
                <ToggleChip
                  key={id}
                  label={id.toUpperCase()}
                  active={cms.navTabs[id]}
                  onClick={() =>
                    updateCms((prev) => ({
                      ...prev,
                      navTabs: { ...prev.navTabs, [id]: !prev.navTabs[id] },
                    }))
                  }
                />
              ))}
            </div>
          </div>

          {/* Home Sections Visibility */}
          <div className="rounded-2xl bg-card p-4 shadow-card space-y-2">
            <p className="text-sm font-extrabold">
              {t("Home Page Sections", "होम पेज सेक्शन कंट्रोल")}
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(Object.keys(cms.homeSections) as HomeSectionId[]).map((id) => (
                <ToggleChip
                  key={id}
                  label={id}
                  active={cms.homeSections[id]}
                  onClick={() =>
                    updateCms((prev) => ({
                      ...prev,
                      homeSections: { ...prev.homeSections, [id]: !prev.homeSections[id] },
                    }))
                  }
                />
              ))}
            </div>
          </div>

          {/* Services Sub-tabs Visibility */}
          <div className="rounded-2xl bg-card p-4 shadow-card space-y-2">
            <p className="text-sm font-extrabold">
              {t("Services & Runner Sub-Tabs", "सर्विसेज़ और रनर टैब")}
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(Object.keys(cms.servicesTabs) as ServicesTabId[]).map((id) => (
                <ToggleChip
                  key={id}
                  label={id}
                  active={cms.servicesTabs[id]}
                  onClick={() =>
                    updateCms((prev) => ({
                      ...prev,
                      servicesTabs: { ...prev.servicesTabs, [id]: !prev.servicesTabs[id] },
                    }))
                  }
                />
              ))}
            </div>
          </div>

          {/* Live Fees & Logistics Rules */}
          <div className="rounded-2xl bg-card p-4 shadow-card space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-extrabold">
                {t(
                  "Live Pricing, Min Order & Weight Rules",
                  "लाइव शुल्क, मिनिमम ऑर्डर व वज़न नियम",
                )}
              </p>
              <button
                type="button"
                onClick={() => {
                  resetCms();
                  toast.success(t("Reset to default config", "डिफ़ॉल्ट सेटिंग वापस लागू हो गई"));
                }}
                className="press flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-[11px] font-bold text-muted-foreground"
              >
                <RotateCcw className="h-3 w-3" /> {t("Reset", "रीसेट")}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {(
                [
                  ["minMarketOrder", "Min Market Order ₹"],
                  ["freeDeliveryAbove", "Free Delivery Above ₹"],
                  ["visitCharge", "Mistri Visit Fee ₹"],
                  ["streetDelivery", "Street Food Delivery ₹"],
                  ["stallPickupExtra", "Famous Stall Extra ₹"],
                  ["platformFee", "Restaurant Platform Fee ₹"],
                  ["runnerBaseFee", "Runner Base Fee ₹"],
                  ["runnerIncludedKm", "Runner Included Km"],
                  ["runnerPerKm", "Runner Per-Km ₹"],
                  ["runnerExtraStop", "Runner Extra Stop ₹"],
                  ["runnerHeavySurcharge", "Runner 5-10kg Fee ₹"],
                  ["bikeMaxKg", "Bike Max Weight (kg)"],
                ] as [keyof CmsFees, string][]
              ).map(([key, label]) => (
                <label key={key} className="space-y-1 text-xs">
                  <span className="block font-bold text-muted-foreground">{label}</span>
                  <input
                    type="number"
                    value={cms.fees[key]}
                    onChange={(e) => updateFee(key, e.target.value)}
                    className="h-9 w-full rounded-xl bg-muted px-3 text-sm font-bold outline-none"
                  />
                </label>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: OPERATIONS, E-RICKSHAW DEMANDS & APPLICATIONS */}
      {tab === "ops" && (
        <div className="animate-tab-in space-y-4">
          {/* E-Rickshaw & Heavy Load / Reverse Demands */}
          <div className="rounded-2xl bg-card p-4 shadow-card">
            <p className="mb-2 flex items-center gap-1.5 text-sm font-extrabold">
              <Truck className="h-4 w-4 text-primary" />
              {t("E-Rickshaw & Reverse Demands", "ई-रिक्शा और लाइव डिमांड")} ({demands.length})
            </p>
            {demands.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                {t("No open demands right now.", "अभी कोई डिमांड नहीं है।")}
              </p>
            ) : (
              <div className="space-y-2">
                {demands.map((d) => (
                  <div
                    key={d.id}
                    className={`rounded-xl p-3 ${
                      d.category === "erikshaw"
                        ? "border border-amber bg-amber-soft/30"
                        : "bg-muted"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-extrabold">
                          {d.category === "erikshaw" ? "🛺 " : ""}
                          {d.title}
                        </p>
                        {d.details && (
                          <p className="mt-0.5 text-[11px] text-muted-foreground">{d.details}</p>
                        )}
                        <p className="mt-0.5 text-[10px] text-muted-foreground">
                          {d.location ?? "Banda"} · {d.budget ?? "—"} ·{" "}
                          {new Date(d.created_at).toLocaleString("en-IN", {
                            timeZone: "Asia/Kolkata",
                          })}
                        </p>
                      </div>
                      <select
                        value={d.status}
                        onChange={(e) => void setDemandStatus(d.id, e.target.value)}
                        className="h-8 shrink-0 rounded-lg bg-card px-2 text-xs font-bold outline-none"
                      >
                        {DEMAND_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s.replace(/_/g, " ")}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Seller & Delivery Applications */}
          <div className="rounded-2xl bg-card p-4 shadow-card">
            <p className="mb-2 text-sm font-extrabold">
              {t("Seller & delivery applications", "सेलर और डिलीवरी आवेदन")}
            </p>
            {listings.length === 0 && (
              <p className="text-xs text-muted-foreground">
                {t("No applications yet.", "अभी कोई आवेदन नहीं है।")}
              </p>
            )}
            <div className="space-y-2">
              {listings.map((listing) => (
                <div key={listing.id} className="rounded-xl bg-muted p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold">{listing.title}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {listing.provider_name ?? "—"} · {listing.kind} ·{" "}
                        {listing.location ?? "Banda"}
                      </p>
                    </div>
                    <span className="text-[10px] font-bold text-muted-foreground">
                      {listing.status}
                    </span>
                  </div>
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={() => void setListingStatus(listing.id, "approved")}
                      className="press rounded-lg bg-primary px-3 py-1.5 text-[10px] font-bold text-primary-foreground"
                    >
                      {t("Approve", "मंज़ूर")}
                    </button>
                    <button
                      type="button"
                      onClick={() => void setListingStatus(listing.id, "rejected")}
                      className="press rounded-lg border border-border px-3 py-1.5 text-[10px] font-bold"
                    >
                      {t("Reject", "अस्वीकार")}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Orders */}
          <div className="rounded-2xl bg-card p-4 shadow-card">
            <p className="mb-2 text-sm font-extrabold">{t("Recent orders", "हाल के ऑर्डर")}</p>
            {orders.length === 0 && (
              <p className="text-xs text-muted-foreground">
                {t("No orders yet.", "अभी कोई ऑर्डर नहीं।")}
              </p>
            )}
            {orders.map((o) => (
              <div key={o.id} className="border-b border-border py-2 last:border-0">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold">
                    #{o.id.slice(0, 8).toUpperCase()} · {o.section}
                  </span>
                  <span className="font-bold">{rupees(Number(o.total))}</span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  {o.area ?? "Banda"} ·{" "}
                  {new Date(o.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <select
                    value={o.status}
                    onChange={(e) => void setStatus(o.id, e.target.value)}
                    className="h-8 rounded-lg bg-muted px-2 text-xs outline-none"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => void sendToDelivery(o)}
                    className="press rounded-lg bg-primary px-2 py-1.5 text-[10px] font-bold text-primary-foreground"
                  >
                    {t("Send to delivery", "डिलीवरी के लिए भेजें")}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Mini-ATM Requests */}
          <div className="rounded-2xl bg-card p-4 shadow-card">
            <p className="mb-2 text-sm font-extrabold">
              {t("Mini-ATM requests", "मिनी-एटीएम रिक्वेस्ट")}
            </p>
            {atm.length === 0 && (
              <p className="text-xs text-muted-foreground">
                {t("No requests.", "कोई रिक्वेस्ट नहीं।")}
              </p>
            )}
            {atm.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between border-b border-border py-2 text-xs last:border-0"
              >
                <span>
                  {rupees(Number(r.amount))} · {r.phone ?? "—"}
                </span>
                <select
                  value={r.status}
                  onChange={(e) => void setAtmStatus(r.id, e.target.value)}
                  className="h-8 rounded-lg bg-muted px-2 text-xs outline-none"
                >
                  {["pending", "approved", "delivered", "cancelled"].map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function VisibilityList({
  title,
  items,
  isHidden,
  onToggle,
}: {
  title: string;
  items: { id: string; label: string; imageKey: string }[];
  isHidden: (id: string) => boolean;
  onToggle: (id: string) => void;
}) {
  return (
    <div className="mt-2 rounded-xl bg-muted/50 p-2.5">
      <p className="mb-1.5 text-[11px] font-extrabold text-muted-foreground">
        {title} ({items.length})
      </p>
      <div className="max-h-40 space-y-1 overflow-y-auto">
        {items.map((it) => {
          const hidden = isHidden(it.id);
          return (
            <div
              key={it.id}
              className="flex items-center justify-between gap-2 rounded-lg bg-card px-2 py-1"
            >
              <img src={img(it.imageKey)} alt="" className="h-6 w-6 rounded object-cover" />
              <span className="min-w-0 flex-1 truncate text-[11px] font-semibold">{it.label}</span>
              <button
                type="button"
                onClick={() => onToggle(it.id)}
                className={`press flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold ${
                  !hidden ? "bg-primary-soft text-primary" : "bg-muted text-muted-foreground"
                }`}
              >
                {!hidden ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                {!hidden ? "Live" : "Hidden"}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ToggleChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`press flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
        active
          ? "border-primary bg-primary-soft text-primary"
          : "border-border bg-muted/40 text-muted-foreground line-through"
      }`}
    >
      <span className="truncate">{label}</span>
      <span>{active ? "ON" : "OFF"}</span>
    </button>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-card p-3 shadow-card">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className="text-base font-black">{value}</p>
    </div>
  );
}
