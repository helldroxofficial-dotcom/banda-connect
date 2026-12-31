import { createServerFn } from "@tanstack/react-start";

export const getMapsClientKey = createServerFn({ method: "GET" }).handler(async () => {
  const apiKey =
    process.env["VITE_GOOGLE_MAPS_API_KEY"] || process.env["GOOGLE_MAPS_API_KEY"] || "";
  return { apiKey };
});

export const reverseGeocodeCoords = createServerFn({ method: "POST" })
  .inputValidator((input: { lat: number; lng: number; lang?: "en" | "hi" }) => input)
  .handler(async ({ data }): Promise<{ address: string | null }> => {
    const apiKey =
      process.env["GOOGLE_MAPS_API_KEY"] || process.env["VITE_GOOGLE_MAPS_API_KEY"] || "";
    if (!apiKey || !Number.isFinite(data.lat) || !Number.isFinite(data.lng)) {
      return { address: null };
    }
    try {
      const url = new URL("https://maps.googleapis.com/maps/api/geocode/json");
      url.searchParams.set("latlng", `${data.lat},${data.lng}`);
      url.searchParams.set("language", data.lang === "hi" ? "hi" : "en");
      url.searchParams.set("key", apiKey);
      const res = await fetch(url.toString());
      if (!res.ok) return { address: null };
      const json = (await res.json()) as {
        status?: string;
        results?: Array<{ formatted_address?: string }>;
      };
      if (json.status === "OK" && json.results?.[0]?.formatted_address) {
        return { address: json.results[0].formatted_address };
      }
      return { address: null };
    } catch {
      return { address: null };
    }
  });
