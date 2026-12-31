import { useRef, useState } from "react";
import { ImagePlus, Link as LinkIcon, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { IMAGES, img } from "@/lib/images";
import { useApp } from "@/lib/app-store";

async function compressImageFile(file: File, maxDim = 680): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("Invalid image file"));
      image.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(image.width, image.height));
        const width = Math.max(1, Math.round(image.width * scale));
        const height = Math.max(1, Math.round(image.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(image, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.8));
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function ImagePickerField({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (val: string) => void;
  label?: string;
}) {
  const { t } = useApp();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [mode, setMode] = useState<"upload" | "url" | "preset">("upload");
  const [urlInput, setUrlInput] = useState(value.startsWith("http") ? value : "");
  const [busy, setBusy] = useState(false);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const dataUrl = await compressImageFile(file);
      onChange(dataUrl);
      toast.success(t("Photo attached!", "फोटो जुड़ गई!"));
    } catch {
      toast.error(t("Could not process image", "फोटो प्रोसेस नहीं हो सकी"));
    } finally {
      setBusy(false);
      e.target.value = "";
    }
  };

  return (
    <div className="space-y-2 rounded-xl border border-border bg-muted/40 p-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-[11px] font-bold text-foreground">
          <ImagePlus className="h-3.5 w-3.5 text-primary" />
          {label ?? t("Product / Item Image", "प्रोडक्ट / आइटम फोटो")}
        </span>
        <div className="flex gap-1">
          {(
            [
              { id: "upload", label: t("Upload", "अपलोड") },
              { id: "url", label: "URL" },
              { id: "preset", label: t("Gallery", "गैलरी") },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`press rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                mode === m.id
                  ? "bg-primary text-primary-foreground"
                  : "bg-card text-muted-foreground"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-border bg-card">
          <img src={img(value)} alt="Preview" className="h-full w-full object-cover" />
          {value.startsWith("data:") && (
            <button
              type="button"
              onClick={() => onChange("grocery-atta")}
              aria-label="Reset image"
              className="absolute right-0.5 top-0.5 rounded-full bg-card/90 p-0.5 text-foreground shadow"
            >
              <X className="h-2.5 w-2.5" />
            </button>
          )}
        </div>

        <div className="min-w-0 flex-1">
          {mode === "upload" && (
            <>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={(e) => void handleFile(e)}
                className="hidden"
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => fileRef.current?.click()}
                className="press flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-primary/60 bg-primary-soft/60 py-2.5 text-xs font-extrabold text-primary disabled:opacity-60"
              >
                <Upload className="h-3.5 w-3.5" />
                {busy
                  ? t("Compressing photo…", "फोटो तैयार हो रही है…")
                  : t("Attach Photo from Device", "फोन/कंप्यूटर से फोटो लगाएं")}
              </button>
            </>
          )}

          {mode === "url" && (
            <div className="flex gap-1.5">
              <input
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://example.com/photo.jpg"
                className="h-9 min-w-0 flex-1 rounded-xl border border-border bg-card px-2.5 text-xs outline-none focus:border-primary"
              />
              <button
                type="button"
                onClick={() => {
                  if (!urlInput.trim().startsWith("http")) {
                    toast.error(t("Enter valid http/https image URL", "सही http/https URL डालें"));
                    return;
                  }
                  onChange(urlInput.trim());
                  toast.success(t("Image URL attached", "इमेज लिंक जुड़ गया"));
                }}
                className="press flex items-center gap-1 rounded-xl bg-primary px-2.5 text-[11px] font-bold text-primary-foreground"
              >
                <LinkIcon className="h-3 w-3" />
                {t("Use", "लगाएं")}
              </button>
            </div>
          )}

          {mode === "preset" && (
            <select
              value={value in IMAGES ? value : "grocery-atta"}
              onChange={(e) => onChange(e.target.value)}
              className="h-9 w-full rounded-xl border border-border bg-card px-2.5 text-xs outline-none focus:border-primary"
            >
              {Object.keys(IMAGES).map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {mode === "preset" && (
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pt-1">
          {Object.keys(IMAGES)
            .slice(0, 18)
            .map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => onChange(k)}
                className={`press shrink-0 overflow-hidden rounded-lg border-2 ${
                  value === k ? "border-primary" : "border-transparent"
                }`}
              >
                <img src={IMAGES[k]} alt={k} className="h-9 w-9 object-cover" />
              </button>
            ))}
        </div>
      )}
    </div>
  );
}
