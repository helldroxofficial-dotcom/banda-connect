import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  AdvancedMarker,
  APIProvider,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
} from "@vis.gl/react-google-maps";
import { useServerFn } from "@tanstack/react-start";
import {
  Check,
  Crosshair,
  Loader2,
  Map as MapIcon,
  MapPin,
  Navigation,
  Search,
  Store,
  Utensils,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { getMapsClientKey, reverseGeocodeCoords } from "@/lib/maps.functions";
import { useApp } from "@/lib/app-store";
import {
  BANDA_CENTER,
  BANDA_LANDMARKS,
  haversineKm,
  resolveBandaCoords,
  searchBandaPlaces,
  type BandaPlaceSuggestion,
  type RunnerStep,
} from "@/lib/local-data";

const MapsReadyContext = createContext(false);

type GmpLatLng = { lat: () => number; lng: () => number };
type GmpLatLngBounds = {
  extend: (latLng: { lat: number; lng: number }) => void;
};
type GmpPolyline = { setMap: (map: unknown) => void };
type GmpAutocompleteSuggestion = {
  placePrediction?: {
    text: { text: string };
    toPlace: () => {
      fetchFields: (opts: { fields: string[] }) => Promise<void>;
      formattedAddress?: string;
      displayName?: string;
      location?: GmpLatLng;
    };
  };
};
type GmpGlobalMaps = {
  maps?: {
    LatLngBounds?: new (sw?: unknown, ne?: unknown) => GmpLatLngBounds;
    Polyline?: new (opts: Record<string, unknown>) => GmpPolyline;
  };
};

export function useMapsReady() {
  return useContext(MapsReadyContext);
}

function isQuotaError(err: unknown): boolean {
  const s =
    typeof err === "string" ? err : err instanceof Error ? err.message : JSON.stringify(err ?? "");
  return (
    s.includes("RESOURCE_EXHAUSTED") ||
    s.includes("OVER_QUERY_LIMIT") ||
    s.includes("OverQuotaMapError") ||
    s.includes("QuotaExceededError") ||
    s.includes("429")
  );
}

function dispatchQuotaExceeded() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("gmp-quota-exceeded"));
  }
}

let cachedClientMapsKey = (import.meta.env["VITE_GOOGLE_MAPS_API_KEY"] as string | undefined) || "";

function readLatLng(loc: unknown): { lat: number; lng: number } | null {
  if (!loc || typeof loc !== "object") return null;
  const obj = loc as { lat?: unknown; lng?: unknown };
  const latVal = typeof obj.lat === "function" ? (obj.lat as () => number)() : Number(obj.lat);
  const lngVal = typeof obj.lng === "function" ? (obj.lng as () => number)() : Number(obj.lng);
  if (Number.isFinite(latVal) && Number.isFinite(lngVal)) {
    return { lat: latVal, lng: lngVal };
  }
  return null;
}

export function MapsApiWrapper({ children }: { children: ReactNode }) {
  const { lang } = useApp();
  const fetchKey = useServerFn(getMapsClientKey);
  const [apiKey, setApiKey] = useState<string>(() => cachedClientMapsKey);
  const stableLangRef = useRef(lang === "hi" ? "hi" : "en");

  useEffect(() => {
    if (cachedClientMapsKey) {
      if (apiKey !== cachedClientMapsKey) setApiKey(cachedClientMapsKey);
      return;
    }
    let cancelled = false;
    void fetchKey()
      .then((res) => {
        if (!cancelled && res?.apiKey) {
          cachedClientMapsKey = res.apiKey;
          setApiKey(res.apiKey);
        }
      })
      .catch(() => {
        /* ignore if unavailable */
      });
    return () => {
      cancelled = true;
    };
  }, [fetchKey, apiKey]);

  if (!apiKey) {
    return <MapsReadyContext.Provider value={false}>{children}</MapsReadyContext.Provider>;
  }

  return (
    <MapsReadyContext.Provider value={true}>
      <APIProvider
        apiKey={apiKey}
        libraries={["places", "routes", "marker"]}
        language={stableLangRef.current}
        region="IN"
      >
        {children}
      </APIProvider>
    </MapsReadyContext.Provider>
  );
}

export type PlaceSelection = {
  address: string;
  lat: number;
  lng: number;
};

function nearestBandaAreaLabel(lat: number, lng: number, lang: "en" | "hi"): string {
  let best = BANDA_LANDMARKS[0];
  let bestDist = Infinity;
  for (const lm of BANDA_LANDMARKS) {
    const d = haversineKm({ lat, lng }, { lat: lm.lat, lng: lm.lng });
    if (d < bestDist) {
      bestDist = d;
      best = lm;
    }
  }
  if (best && bestDist <= 3.5) {
    const label = lang === "hi" ? best.hindi : best.name;
    return bestDist < 0.25 ? label : `Near ${label} (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
  }
  return `Pinned (${lat.toFixed(4)}, ${lng.toFixed(4)}), Banda`;
}

function PlaceKindIcon({ kind }: { kind: BandaPlaceSuggestion["kind"] }) {
  if (kind === "shop") return <Store className="h-3.5 w-3.5 shrink-0 text-primary" />;
  if (kind === "stall" || kind === "restaurant")
    return <Utensils className="h-3.5 w-3.5 shrink-0 text-amber-foreground" />;
  if (kind === "clinic") return <MapPin className="h-3.5 w-3.5 shrink-0 text-rose-500" />;
  return <Navigation className="h-3.5 w-3.5 shrink-0 text-amber" />;
}

export function StopLocationInput({
  value,
  placeholder,
  onChange,
  onSelectPlace,
  onFocus,
  onOpenMap,
  hasCoords,
  stopLabel,
  lat,
  lng,
}: {
  value: string;
  placeholder: string;
  onChange: (val: string) => void;
  onSelectPlace: (place: PlaceSelection) => void;
  onFocus?: () => void;
  onOpenMap?: () => void;
  hasCoords?: boolean;
  stopLabel?: string;
  lat?: number;
  lng?: number;
}) {
  const { t, lang } = useApp();
  const mapsReady = useMapsReady();
  const placesLib = useMapsLibrary("places");
  const [open, setOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [internalModalOpen, setInternalModalOpen] = useState(false);
  const [googleSuggestions, setGoogleSuggestions] = useState<GmpAutocompleteSuggestion[]>([]);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const sessionTokenRef = useRef<unknown>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Close suggestion dropdown ONLY when clicking outside the entire wrapper (never on scroll/drag!)
  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: PointerEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", handleOutside);
    return () => document.removeEventListener("pointerdown", handleOutside);
  }, [open]);

  const localMatches = useMemo(() => searchBandaPlaces(value, 14), [value]);

  useEffect(() => {
    if (!mapsReady || !placesLib || !open) return;
    const q = value.trim();
    if (q.length < 2) {
      setGoogleSuggestions([]);
      setFetching(false);
      return;
    }

    let cancelled = false;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      try {
        const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
        if (!sessionTokenRef.current) {
          sessionTokenRef.current = new AutocompleteSessionToken();
        }
        setFetching(true);
        void (
          AutocompleteSuggestion.fetchAutocompleteSuggestions as (
            req: Record<string, unknown>,
          ) => Promise<{
            suggestions?: GmpAutocompleteSuggestion[];
          }>
        )({
          input: q.toLowerCase().includes("banda") ? q : `${q}, Banda`,
          sessionToken: sessionTokenRef.current,
          includedRegionCodes: ["in"],
          locationBias: {
            center: BANDA_CENTER,
            radius: 30000,
          },
        })
          .then((res) => {
            if (!cancelled) setGoogleSuggestions(res.suggestions ?? []);
          })
          .catch((err: unknown) => {
            if (isQuotaError(err)) dispatchQuotaExceeded();
            if (!cancelled) setGoogleSuggestions([]);
          })
          .finally(() => {
            if (!cancelled) setFetching(false);
          });
      } catch (err) {
        if (isQuotaError(err)) dispatchQuotaExceeded();
        if (!cancelled) setFetching(false);
      }
    }, 240);

    return () => {
      cancelled = true;
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [value, mapsReady, placesLib, open]);

  const handleSelectSuggestion = useCallback(
    async (suggestion: GmpAutocompleteSuggestion) => {
      if (!suggestion.placePrediction) return;
      const fallbackLabel = suggestion.placePrediction.text.text || value;
      try {
        const place = suggestion.placePrediction.toPlace();
        await place.fetchFields({
          fields: ["displayName", "formattedAddress", "location"],
        });
        const label = place.formattedAddress || place.displayName || fallbackLabel;
        const parsedLoc = readLatLng(place.location) ?? resolveBandaCoords(label) ?? BANDA_CENTER;
        onSelectPlace({ address: label, lat: parsedLoc.lat, lng: parsedLoc.lng });
        sessionTokenRef.current = null;
        setGoogleSuggestions([]);
        setOpen(false);
      } catch (err) {
        if (isQuotaError(err)) dispatchQuotaExceeded();
        const coords = resolveBandaCoords(fallbackLabel) ?? BANDA_CENTER;
        onSelectPlace({ address: fallbackLabel, lat: coords.lat, lng: coords.lng });
        sessionTokenRef.current = null;
        setOpen(false);
      }
    },
    [onSelectPlace, value],
  );

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      toast.error(t("GPS not supported on this device", "इस डिवाइस पर GPS उपलब्ध नहीं है"));
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const curLat = pos.coords.latitude;
        const curLng = pos.coords.longitude;
        onSelectPlace({
          address: t("Current GPS Location, Banda", "वर्तमान GPS लोकेशन, बांदा"),
          lat: curLat,
          lng: curLng,
        });
        setOpen(false);
        toast.success(t("Live GPS pin locked!", "लाइव GPS लोकेशन सेट हो गई!"));
      },
      () => {
        setLocating(false);
        toast.error(t("Please allow location permission", "कृपया लोकेशन की अनुमति दें"));
      },
      { enableHighAccuracy: true, timeout: 9000, maximumAge: 0 },
    );
  };

  return (
    <div ref={wrapperRef} className="relative">
      <div className="flex flex-wrap items-center gap-1.5 sm:flex-nowrap">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            value={value}
            onFocus={() => {
              setOpen(true);
              onFocus?.();
            }}
            onChange={(e) => {
              onChange(e.target.value);
              setOpen(true);
            }}
            placeholder={placeholder}
            className="h-10 w-full rounded-xl border border-border bg-card pl-8 pr-8 text-sm outline-none transition-colors focus:border-primary"
          />
          {fetching ? (
            <Loader2 className="absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-primary" />
          ) : hasCoords ? (
            <MapPin className="absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-primary" />
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => {
            setOpen(false);
            if (onOpenMap) onOpenMap();
            else setInternalModalOpen(true);
          }}
          title={t("Select on Map", "मैप पर चुनें")}
          className="press flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-primary/50 bg-card px-2.5 text-[11px] font-extrabold text-primary shadow-soft hover:bg-primary-soft"
        >
          <MapIcon className="h-3.5 w-3.5" />
          <span>{t("Map", "मैप")}</span>
        </button>

        <button
          type="button"
          onClick={handleUseGps}
          disabled={locating}
          title={t("Use current GPS", "वर्तमान GPS उपयोग करें")}
          className="press flex h-10 shrink-0 items-center gap-1 rounded-xl border border-primary/40 bg-primary-soft px-2.5 text-[11px] font-extrabold text-primary disabled:opacity-60"
        >
          {locating ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Crosshair className="h-3.5 w-3.5" />
          )}
          <span>{t("GPS", "GPS")}</span>
        </button>
      </div>

      {open && (googleSuggestions.length > 0 || localMatches.length > 0) && (
        <div
          onWheel={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
          className="absolute left-0 right-0 top-11 z-50 max-h-64 overflow-y-auto overscroll-contain touch-pan-y rounded-2xl border border-border bg-card p-1.5 shadow-[var(--shadow-lift)]"
        >
          {googleSuggestions.length > 0 && (
            <>
              <p className="px-2.5 pb-1 pt-0.5 text-[10px] font-extrabold uppercase tracking-wider text-primary">
                {t("Google Maps Suggestions", "गूगल मैप्स सुझाव")}
              </p>
              {googleSuggestions.map((s, idx) => (
                <button
                  key={`g-${idx}`}
                  type="button"
                  onClick={() => void handleSelectSuggestion(s)}
                  className="flex w-full items-start gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition-colors hover:bg-muted"
                >
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                  <span className="line-clamp-2 font-semibold text-foreground">
                    {s.placePrediction?.text.text}
                  </span>
                </button>
              ))}
            </>
          )}

          {localMatches.length > 0 && (
            <>
              <p className="px-2.5 pb-1 pt-1.5 text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                {t("Banda Shops, Stalls & Landmarks", "बांदा की दुकानें, स्टॉल और स्थान")}
              </p>
              {localMatches.map((lm) => (
                <button
                  key={lm.id}
                  type="button"
                  onClick={() => {
                    onSelectPlace({
                      address: lang === "hi" ? lm.hindi : lm.name,
                      lat: lm.lat,
                      lng: lm.lng,
                    });
                    setOpen(false);
                  }}
                  className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition-colors hover:bg-muted"
                >
                  <span className="flex min-w-0 items-start gap-2">
                    <span className="mt-0.5">
                      <PlaceKindIcon kind={lm.kind} />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-foreground">
                        {lang === "hi" ? lm.hindi : lm.name}
                      </span>
                      <span className="block truncate text-[10px] text-muted-foreground">
                        {lang === "hi" ? lm.subHindi : lm.sub}
                      </span>
                    </span>
                  </span>
                  <span className="shrink-0 rounded-md bg-primary-soft px-1.5 py-0.5 text-[10px] font-extrabold text-primary">
                    {lm.kind === "landmark" ? t("Area", "क्षेत्र") : t("Shop", "दुकान")}
                  </span>
                </button>
              ))}
            </>
          )}
        </div>
      )}

      {!onOpenMap && internalModalOpen && (
        <MapPickerModal
          open={internalModalOpen}
          initialAddress={value}
          {...(typeof lat === "number" ? { initialLat: lat } : {})}
          {...(typeof lng === "number" ? { initialLng: lng } : {})}
          {...(stopLabel ? { stopLabel } : {})}
          onClose={() => setInternalModalOpen(false)}
          onConfirm={(sel) => {
            onSelectPlace(sel);
            setInternalModalOpen(false);
          }}
        />
      )}
    </div>
  );
}

function ModalPanHelper({ center }: { center: { lat: number; lng: number } }) {
  const map = useMap();
  const { lat, lng } = center;
  useEffect(() => {
    if (!map) return;
    map.panTo({ lat, lng });
  }, [map, lat, lng]);
  return null;
}

export function MapPickerModal({
  open,
  initialAddress,
  initialLat,
  initialLng,
  stopLabel,
  onConfirm,
  onClose,
}: {
  open: boolean;
  initialAddress?: string;
  initialLat?: number;
  initialLng?: number;
  stopLabel?: string;
  onConfirm: (place: PlaceSelection) => void;
  onClose: () => void;
}) {
  const { t, lang } = useApp();
  const mapsReady = useMapsReady();
  const placesLib = useMapsLibrary("places");
  const reverseGeocodeFn = useServerFn(reverseGeocodeCoords);

  const startCoords = useMemo(() => {
    if (typeof initialLat === "number" && typeof initialLng === "number") {
      return { lat: initialLat, lng: initialLng };
    }
    if (initialAddress) {
      return resolveBandaCoords(initialAddress) ?? BANDA_CENTER;
    }
    return BANDA_CENTER;
  }, [initialLat, initialLng, initialAddress]);

  const [pinCoords, setPinCoords] = useState<{ lat: number; lng: number }>(startCoords);
  const [address, setAddress] = useState<string>(initialAddress || "");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const [googleSuggestions, setGoogleSuggestions] = useState<GmpAutocompleteSuggestion[]>([]);
  const searchRef = useRef<HTMLDivElement | null>(null);
  const sessionTokenRef = useRef<unknown>(null);
  const wasOpenRef = useRef(false);
  const reverseReqIdRef = useRef(0);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setPinCoords(startCoords);
      setAddress(initialAddress || nearestBandaAreaLabel(startCoords.lat, startCoords.lng, lang));
      setSearchQuery("");
      setDropdownOpen(false);
    }
    wasOpenRef.current = open;
  }, [open, startCoords, initialAddress, lang]);

  useEffect(() => {
    if (!dropdownOpen) return;
    const onOutside = (e: PointerEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("pointerdown", onOutside);
    return () => document.removeEventListener("pointerdown", onOutside);
  }, [dropdownOpen]);

  const localResults = useMemo(() => searchBandaPlaces(searchQuery, 14), [searchQuery]);

  useEffect(() => {
    if (!open || !mapsReady || !placesLib || !dropdownOpen) return;
    const q = searchQuery.trim();
    if (q.length < 2) {
      setGoogleSuggestions([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      try {
        const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
        if (!sessionTokenRef.current) {
          sessionTokenRef.current = new AutocompleteSessionToken();
        }
        void (
          AutocompleteSuggestion.fetchAutocompleteSuggestions as (
            req: Record<string, unknown>,
          ) => Promise<{
            suggestions?: GmpAutocompleteSuggestion[];
          }>
        )({
          input: q.toLowerCase().includes("banda") ? q : `${q}, Banda`,
          sessionToken: sessionTokenRef.current,
          includedRegionCodes: ["in"],
          locationBias: { center: BANDA_CENTER, radius: 30000 },
        })
          .then((res) => {
            if (!cancelled) setGoogleSuggestions(res.suggestions ?? []);
          })
          .catch((err: unknown) => {
            if (isQuotaError(err)) dispatchQuotaExceeded();
            if (!cancelled) setGoogleSuggestions([]);
          });
      } catch (err) {
        if (isQuotaError(err)) dispatchQuotaExceeded();
        if (!cancelled) setGoogleSuggestions([]);
      }
    }, 240);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, searchQuery, mapsReady, placesLib, dropdownOpen]);

  const updatePinWithReverseLookup = useCallback(
    (coords: { lat: number; lng: number }, customLabel?: string) => {
      setPinCoords(coords);
      const reqId = ++reverseReqIdRef.current;
      if (customLabel) {
        setAddress(customLabel);
        return;
      }
      const fallbackLabel = nearestBandaAreaLabel(coords.lat, coords.lng, lang);
      setAddress(fallbackLabel);

      if (mapsReady) {
        void reverseGeocodeFn({ data: { lat: coords.lat, lng: coords.lng, lang } })
          .then((res) => {
            if (reqId === reverseReqIdRef.current && res?.address) {
              setAddress(res.address);
            }
          })
          .catch(() => {
            /* keep nearest Banda area fallback */
          });
      }
    },
    [lang, mapsReady, reverseGeocodeFn],
  );

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      toast.error(t("GPS not supported", "GPS उपलब्ध नहीं"));
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        updatePinWithReverseLookup(
          { lat: pos.coords.latitude, lng: pos.coords.longitude },
          t("Current GPS Location, Banda", "वर्तमान GPS लोकेशन, बांदा"),
        );
        toast.success(t("GPS pin centered!", "GPS पिन सेट हो गया!"));
      },
      () => {
        setLocating(false);
        toast.error(t("Please allow GPS permission", "GPS की अनुमति दें"));
      },
      { enableHighAccuracy: true, timeout: 9000, maximumAge: 0 },
    );
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-border bg-card shadow-[var(--shadow-lift)] sm:rounded-3xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-primary">
              {stopLabel || t("Pin Stop Location", "लोकेशन पिन चुनें")}
            </p>
            <h3 className="text-sm font-black text-foreground">
              {t("Tap Map or Search Shop / Area", "मैप पर टैप करें या दुकान/जगह खोजें")}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("Close", "बंद करें")}
            className="press grid h-9 w-9 place-items-center rounded-full bg-muted text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search + GPS Bar inside Modal */}
        <div ref={searchRef} className="relative border-b border-border bg-muted/30 p-3">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                value={searchQuery}
                onFocus={() => setDropdownOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setDropdownOpen(true);
                }}
                placeholder={t(
                  "Search Chhappan Bhog, Sahu Sweets, Civil Lines…",
                  "दुकान या मोहल्ला खोजें (जैसे छप्पन भोग, सिविल लाइंस…)",
                )}
                className="h-10 w-full rounded-xl border border-border bg-card pl-8 pr-3 text-xs font-medium outline-none focus:border-primary"
              />
            </div>
            <button
              type="button"
              onClick={handleUseGps}
              disabled={locating}
              className="press flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-primary-soft px-3 text-xs font-extrabold text-primary disabled:opacity-60"
            >
              {locating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Crosshair className="h-3.5 w-3.5" />
              )}
              {t("GPS", "GPS")}
            </button>
          </div>

          {dropdownOpen && (googleSuggestions.length > 0 || localResults.length > 0) && (
            <div
              onWheel={(e) => e.stopPropagation()}
              onTouchMove={(e) => e.stopPropagation()}
              className="absolute left-3 right-3 top-14 z-50 max-h-60 overflow-y-auto overscroll-contain touch-pan-y rounded-2xl border border-border bg-card p-1.5 shadow-[var(--shadow-lift)]"
            >
              {googleSuggestions.map((s, idx) => (
                <button
                  key={`mg-${idx}`}
                  type="button"
                  onClick={() => {
                    if (!s.placePrediction) return;
                    const predText = s.placePrediction.text.text || searchQuery;
                    const p = s.placePrediction.toPlace();
                    void p
                      .fetchFields({ fields: ["displayName", "formattedAddress", "location"] })
                      .then(() => {
                        const lbl = p.formattedAddress || p.displayName || predText;
                        const c = readLatLng(p.location) ?? resolveBandaCoords(lbl) ?? BANDA_CENTER;
                        updatePinWithReverseLookup(c, lbl);
                        setSearchQuery(lbl);
                        sessionTokenRef.current = null;
                        setDropdownOpen(false);
                      })
                      .catch((err: unknown) => {
                        if (isQuotaError(err)) dispatchQuotaExceeded();
                        const fallbackCoords = resolveBandaCoords(predText) ?? BANDA_CENTER;
                        updatePinWithReverseLookup(fallbackCoords, predText);
                        setSearchQuery(predText);
                        sessionTokenRef.current = null;
                        setDropdownOpen(false);
                      });
                  }}
                  className="flex w-full items-start gap-2 rounded-xl px-2.5 py-2 text-left text-xs hover:bg-muted"
                >
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                  <span className="font-semibold text-foreground">
                    {s.placePrediction?.text.text}
                  </span>
                </button>
              ))}

              {localResults.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    const lbl = lang === "hi" ? item.hindi : item.name;
                    updatePinWithReverseLookup({ lat: item.lat, lng: item.lng }, lbl);
                    setSearchQuery(lbl);
                    setDropdownOpen(false);
                  }}
                  className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs hover:bg-muted"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <PlaceKindIcon kind={item.kind} />
                    <span className="truncate font-semibold text-foreground">
                      {lang === "hi" ? item.hindi : item.name}
                    </span>
                  </span>
                  <span className="shrink-0 text-[10px] font-bold text-primary">
                    {t("Pin", "चुनें")}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Interactive Map Canvas OR Local Area Selector Fallback */}
        <div className="relative flex-1 overflow-y-auto">
          {mapsReady ? (
            <div className="relative h-[290px] w-full sm:h-[340px]">
              <GoogleMap
                mapId="DEMO_MAP_ID"
                internalUsageAttributionIds={["gmp_mcp_codeassist_v1_aistudio"]}
                defaultCenter={startCoords}
                defaultZoom={15}
                gestureHandling="greedy"
                className="h-full w-full"
                onClick={(ev) => {
                  const pt = readLatLng(ev.detail?.latLng);
                  if (!pt) return;
                  updatePinWithReverseLookup(pt);
                }}
              >
                <ModalPanHelper center={pinCoords} />
                <AdvancedMarker
                  position={pinCoords}
                  draggable
                  onDragEnd={(ev) => {
                    const pt = readLatLng(ev.latLng);
                    if (pt) {
                      updatePinWithReverseLookup(pt);
                    }
                  }}
                  title={address || "Selected Pin"}
                >
                  <Pin background="#0d9488" borderColor="#ffffff" glyphColor="#ffffff" />
                </AdvancedMarker>
              </GoogleMap>
              <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-card/90 px-3 py-1 text-[11px] font-bold text-foreground shadow-soft backdrop-blur">
                {t("Tap map or drag pin to adjust", "मैप पर टैप करें या पिन खिसकाएं")}
              </span>
            </div>
          ) : (
            <div className="space-y-2 p-3">
              <p className="text-xs font-bold text-muted-foreground">
                {t("Quick Select Banda Locality / Shop", "बांदा के मुख्य स्थान या दुकान चुनें")}
              </p>
              <div className="grid max-h-[260px] grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
                {searchBandaPlaces("", 16).map((p) => {
                  const active =
                    Math.abs(pinCoords.lat - p.lat) < 0.0004 &&
                    Math.abs(pinCoords.lng - p.lng) < 0.0004;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() =>
                        updatePinWithReverseLookup(
                          { lat: p.lat, lng: p.lng },
                          lang === "hi" ? p.hindi : p.name,
                        )
                      }
                      className={`press flex items-center gap-2 rounded-xl border p-2.5 text-left text-xs ${
                        active
                          ? "border-primary bg-primary-soft font-bold text-primary"
                          : "border-border bg-muted/40 text-foreground"
                      }`}
                    >
                      <PlaceKindIcon kind={p.kind} />
                      <span className="truncate">{lang === "hi" ? p.hindi : p.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Selected Address & Confirm Bar */}
        <div className="space-y-2.5 border-t border-border bg-card p-3.5">
          <div className="flex items-start gap-2 rounded-xl bg-muted/50 px-3 py-2">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-extrabold text-foreground">
                {address || t("Selected Map Location", "चुनी गई लोकेशन")}
              </p>
              <p className="font-mono text-[10px] text-muted-foreground">
                {pinCoords.lat.toFixed(5)}, {pinCoords.lng.toFixed(5)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              onConfirm({
                address:
                  address.trim() || nearestBandaAreaLabel(pinCoords.lat, pinCoords.lng, lang),
                lat: pinCoords.lat,
                lng: pinCoords.lng,
              })
            }
            className="press flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-primary text-sm font-extrabold text-primary-foreground shadow-[var(--shadow-float)]"
          >
            <Check className="h-4 w-4" />
            {t("Confirm Pin Location", "यह लोकेशन कन्फर्म करें")}
          </button>
        </div>
      </div>
    </div>
  );
}

function computeHaversineLegList(steps: RunnerStep[]): number[] {
  const pts = steps.map((s) =>
    typeof s.lat === "number" && typeof s.lng === "number"
      ? { lat: s.lat, lng: s.lng }
      : resolveBandaCoords(s.address),
  );
  const legs: number[] = [0];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    if (a && b) {
      legs.push(Math.max(0.4, Math.round(haversineKm(a, b) * 1.35 * 10) / 10));
    } else {
      legs.push(1.2);
    }
  }
  return legs;
}

export function RouteDistanceSync({
  steps,
  onLegDistances,
}: {
  steps: RunnerStep[];
  onLegDistances: (legKms: number[]) => void;
}) {
  const onLegRef = useRef(onLegDistances);
  onLegRef.current = onLegDistances;
  const stepsRef = useRef(steps);
  stepsRef.current = steps;

  const coordKey = steps
    .map((s) => `${s.lat?.toFixed(5) ?? ""},${s.lng?.toFixed(5) ?? ""},${s.address}`)
    .join("|");

  useEffect(() => {
    onLegRef.current(computeHaversineLegList(stepsRef.current));
  }, [coordKey]);

  return null;
}

function RoutePolylineLayer({
  steps,
  onLegDistances,
}: {
  steps: RunnerStep[];
  onLegDistances: (legKms: number[]) => void;
}) {
  const map = useMap();
  const routesLib = useMapsLibrary("routes");
  const polylinesRef = useRef<GmpPolyline[]>([]);
  const onLegRef = useRef(onLegDistances);
  onLegRef.current = onLegDistances;
  const stepsRef = useRef(steps);
  stepsRef.current = steps;

  const coordKey = steps
    .map((s) => `${s.lat?.toFixed(5) ?? ""},${s.lng?.toFixed(5) ?? ""},${s.address}`)
    .join("|");

  useEffect(() => {
    const currentSteps = stepsRef.current;
    for (const p of polylinesRef.current) {
      p.setMap(null);
    }
    polylinesRef.current = [];

    const validPoints = currentSteps.map((s) =>
      typeof s.lat === "number" && typeof s.lng === "number"
        ? { lat: s.lat, lng: s.lng }
        : resolveBandaCoords(s.address),
    );

    const computeHaversineLegs = () => {
      onLegRef.current(computeHaversineLegList(currentSteps));
    };

    if (!map || !routesLib) {
      computeHaversineLegs();
      return;
    }

    const mappedCoords = validPoints.filter(
      (pt): pt is { lat: number; lng: number } => pt !== null,
    );

    const gmpGoogle = (globalThis as unknown as { google?: GmpGlobalMaps }).google;
    if (mappedCoords.length >= 2 && gmpGoogle?.maps?.LatLngBounds) {
      const bounds = new gmpGoogle.maps.LatLngBounds();
      for (const c of mappedCoords) bounds.extend(c);
      map.fitBounds(bounds as never, 40);
    }

    if (validPoints.some((p) => p === null) || validPoints.length < 2) {
      computeHaversineLegs();
      return;
    }

    const origin = validPoints[0]!;
    const destination = validPoints[validPoints.length - 1]!;
    const intermediates = validPoints.slice(1, -1).map((loc) => ({ location: loc! }));

    let cancelled = false;
    const RouteClass = routesLib.Route as unknown as {
      computeRoutes?: (req: Record<string, unknown>) => Promise<{
        routes?: Array<{
          distanceMeters?: number;
          legs?: Array<{ distanceMeters?: number }>;
          path?: GmpLatLng[];
          polyline?: { encodedPolyline?: string };
          viewport?: { southwest?: unknown; northeast?: unknown } | GmpLatLngBounds;
          createPolylines?: (opts?: Record<string, unknown>) => GmpPolyline[];
        }>;
      }>;
      decode?: (encoded: string) => GmpLatLng[];
      new (): {
        computeRoutes: (req: Record<string, unknown>) => Promise<{
          routes?: Array<{
            distanceMeters?: number;
            legs?: Array<{ distanceMeters?: number }>;
            path?: GmpLatLng[];
            polyline?: { encodedPolyline?: string };
            viewport?: { southwest?: unknown; northeast?: unknown } | GmpLatLngBounds;
            createPolylines?: (opts?: Record<string, unknown>) => GmpPolyline[];
          }>;
        }>;
      };
    };

    const request: Record<string, unknown> = {
      origin,
      destination,
      ...(intermediates.length > 0 ? { intermediates } : {}),
      travelMode: routesLib.TravelMode?.DRIVING ?? "DRIVING",
      fields: ["path", "distanceMeters", "legs", "viewport"],
    };

    const invokeCompute = () => {
      try {
        if (typeof RouteClass?.computeRoutes === "function") {
          return RouteClass.computeRoutes(request);
        }
        if (typeof RouteClass === "function") {
          return new RouteClass().computeRoutes(request);
        }
        return Promise.reject(new Error("Route.computeRoutes unavailable"));
      } catch (err) {
        return Promise.reject(err);
      }
    };

    const routeTimer = setTimeout(() => {
      void invokeCompute()
        .then((res) => {
          if (cancelled) return;
          const primaryRoute = res?.routes?.[0];
          if (!primaryRoute) {
            computeHaversineLegs();
            return;
          }

          if (typeof primaryRoute.createPolylines === "function") {
            const lines = primaryRoute.createPolylines({
              polylineOptions: {
                strokeColor: "#0d9488",
                strokeOpacity: 0.9,
                strokeWeight: 5,
              },
            });
            for (const line of lines) {
              line.setMap(map);
            }
            polylinesRef.current = lines;
          } else if (primaryRoute.path?.length && gmpGoogle?.maps?.Polyline) {
            const line = new gmpGoogle.maps.Polyline({
              path: primaryRoute.path,
              geodesic: true,
              strokeColor: "#0d9488",
              strokeOpacity: 0.9,
              strokeWeight: 5,
              map,
            });
            polylinesRef.current = [line];
          } else if (
            primaryRoute.polyline?.encodedPolyline &&
            typeof RouteClass.decode === "function" &&
            gmpGoogle?.maps?.Polyline
          ) {
            const decoded = RouteClass.decode(primaryRoute.polyline.encodedPolyline);
            const line = new gmpGoogle.maps.Polyline({
              path: decoded,
              geodesic: true,
              strokeColor: "#0d9488",
              strokeOpacity: 0.9,
              strokeWeight: 5,
              map,
            });
            polylinesRef.current = [line];
          }

          if (primaryRoute.viewport) {
            const vp = primaryRoute.viewport as { southwest?: unknown; northeast?: unknown };
            if (vp.southwest && vp.northeast && gmpGoogle?.maps?.LatLngBounds) {
              const bounds = new gmpGoogle.maps.LatLngBounds(vp.southwest, vp.northeast);
              map.fitBounds(bounds as never, 36);
            } else {
              map.fitBounds(primaryRoute.viewport as never, 36);
            }
          }

          const routeLegs = primaryRoute.legs ?? [];
          if (routeLegs.length === currentSteps.length - 1) {
            const computed = [
              0,
              ...routeLegs.map((l) =>
                Math.max(0.3, Math.round(((l.distanceMeters ?? 1000) / 1000) * 10) / 10),
              ),
            ];
            onLegRef.current(computed);
          } else if (typeof primaryRoute.distanceMeters === "number") {
            const avgLeg = Math.max(
              0.4,
              Math.round(
                (primaryRoute.distanceMeters / 1000 / Math.max(1, currentSteps.length - 1)) * 10,
              ) / 10,
            );
            onLegRef.current(currentSteps.map((_, i) => (i === 0 ? 0 : avgLeg)));
          } else {
            computeHaversineLegs();
          }
        })
        .catch((err) => {
          if (cancelled) return;
          if (isQuotaError(err)) dispatchQuotaExceeded();
          computeHaversineLegs();
        });
    }, 260);

    return () => {
      cancelled = true;
      clearTimeout(routeTimer);
      for (const p of polylinesRef.current) p.setMap(null);
      polylinesRef.current = [];
    };
  }, [map, routesLib, coordKey]);

  return null;
}

export function RunnerRouteMap({
  steps,
  activeStopIndex,
  onPickMapPoint,
  onLegDistances,
  onOpenStopModal,
}: {
  steps: RunnerStep[];
  activeStopIndex: number;
  onPickMapPoint: (stopIndex: number, coords: { lat: number; lng: number }) => void;
  onLegDistances: (legKms: number[]) => void;
  onOpenStopModal?: (stopIndex: number) => void;
}) {
  const { t } = useApp();
  const mapsReady = useMapsReady();
  const onLegRef = useRef(onLegDistances);
  onLegRef.current = onLegDistances;
  const stepsRef = useRef(steps);
  stepsRef.current = steps;

  const coordKey = steps
    .map((s) => `${s.lat?.toFixed(5) ?? ""},${s.lng?.toFixed(5) ?? ""},${s.address}`)
    .join("|");

  useEffect(() => {
    if (mapsReady) return;
    onLegRef.current(computeHaversineLegList(stepsRef.current));
  }, [mapsReady, coordKey]);

  const pinPoints = useMemo(
    () =>
      steps.map((s, idx) => {
        const c =
          typeof s.lat === "number" && typeof s.lng === "number"
            ? { lat: s.lat, lng: s.lng }
            : resolveBandaCoords(s.address);
        return c ? { ...c, idx, step: s } : null;
      }),
    [steps],
  );

  if (!mapsReady) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-dashed border-primary/40 bg-muted/40 p-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-xs font-extrabold text-primary">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            {t("Smart Route Auto-Calculator", "स्मार्ट रूट ऑटो-कैलकुलेटर")}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            {pinPoints.filter(Boolean).length}/{steps.length} {t("stops pinned", "स्टॉप पिन")}
          </p>
        </div>
        {onOpenStopModal && (
          <button
            type="button"
            onClick={() => onOpenStopModal(activeStopIndex)}
            className="press shrink-0 rounded-xl bg-primary px-3 py-1.5 text-[11px] font-extrabold text-primary-foreground"
          >
            {t("Select Stop", "जगह चुनें")}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between px-0.5 text-[11px] font-bold text-muted-foreground">
        <span>
          {t(
            `Tap map to move Stop #${activeStopIndex + 1}`,
            `स्टॉप #${activeStopIndex + 1} बदलने के लिए मैप पर टैप करें`,
          )}
        </span>
        {onOpenStopModal && (
          <button
            type="button"
            onClick={() => onOpenStopModal(activeStopIndex)}
            className="press font-extrabold text-primary underline"
          >
            {t("Open Fullscreen Map", "बड़ा मैप खोलें")}
          </button>
        )}
      </div>
      <div className="h-[210px] w-full overflow-hidden rounded-2xl border border-border shadow-card sm:h-[240px]">
        <GoogleMap
          mapId="DEMO_MAP_ID"
          internalUsageAttributionIds={["gmp_mcp_codeassist_v1_aistudio"]}
          defaultCenter={pinPoints.find(Boolean) ?? BANDA_CENTER}
          defaultZoom={14}
          gestureHandling="greedy"
          className="h-full w-full"
          onClick={(ev) => {
            const pt = readLatLng(ev.detail?.latLng);
            if (!pt) return;
            onPickMapPoint(activeStopIndex, pt);
          }}
        >
          {pinPoints.map((pt) => {
            if (!pt) return null;
            const isDrop = pt.step.type === "drop";
            const isActive = pt.idx === activeStopIndex;
            return (
              <AdvancedMarker
                key={`pin-${pt.idx}`}
                position={{ lat: pt.lat, lng: pt.lng }}
                title={`Stop ${pt.idx + 1}: ${pt.step.address}`}
              >
                <Pin
                  background={isDrop ? "#dc2626" : isActive ? "#0d9488" : "#f59e0b"}
                  borderColor="#ffffff"
                  glyphColor="#ffffff"
                  glyphText={String(pt.idx + 1)}
                />
              </AdvancedMarker>
            );
          })}
          <RoutePolylineLayer steps={steps} onLegDistances={onLegDistances} />
        </GoogleMap>
      </div>
    </div>
  );
}

export function SinglePinMap({
  lat,
  lng,
  label,
  onMovePin,
}: {
  lat: number;
  lng: number;
  label?: string;
  onMovePin?: (coords: { lat: number; lng: number }) => void;
}) {
  const mapsReady = useMapsReady();
  const { t } = useApp();

  if (!mapsReady) {
    return (
      <div className="rounded-2xl border border-border bg-muted/50 p-3 text-xs">
        <p className="flex items-center gap-1.5 font-bold text-primary">
          <MapPin className="h-4 w-4" />
          {t("GPS Coordinates Verified", "GPS लोकेशन सत्यापित")}
        </p>
        <p className="mt-1 font-mono text-[11px] text-muted-foreground">
          {lat.toFixed(5)}, {lng.toFixed(5)}
        </p>
      </div>
    );
  }

  return (
    <div className="h-[200px] w-full overflow-hidden rounded-2xl border border-border shadow-card">
      <GoogleMap
        mapId="DEMO_MAP_ID"
        internalUsageAttributionIds={["gmp_mcp_codeassist_v1_aistudio"]}
        defaultCenter={{ lat, lng }}
        defaultZoom={16}
        gestureHandling="greedy"
        className="h-full w-full"
        onClick={(ev) => {
          const pt = readLatLng(ev.detail?.latLng);
          if (pt && onMovePin) {
            onMovePin(pt);
          }
        }}
      >
        <AdvancedMarker position={{ lat, lng }} title={label || "Delivery Pin"}>
          <Pin background="#0d9488" borderColor="#ffffff" glyphColor="#ffffff" />
        </AdvancedMarker>
      </GoogleMap>
    </div>
  );
}
