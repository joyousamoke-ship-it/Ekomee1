"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ImagePlus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/app/lib/client";
import { saveBranding } from "@/app/actions/branding/save-branding";
import { brandVars, DEFAULT_BRAND, ensureReadable, isHex } from "@/app/lib/branding";
import { SchoolMark } from "@/app/components/dashboard/schoolmark";

const SWATCHES = ["#4338CA", "#0D9488", "#2563EB", "#7C3AED", "#DB2777", "#DC2626", "#EA580C", "#15803D"];
const TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX_INPUT = 5 * 1024 * 1024;

const size = (bytes: number) =>
  bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

// Shrinks to at most 256px and converts to WebP, which is what makes pages load fast
async function optimiseLogo(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 256 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No canvas");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.85));
  if (!blob || blob.type !== "image/webp") throw new Error("WebP not supported");
  return blob;
}

type Picked = { blob: Blob; url: string; from: number };

export function BrandingForm({
  schoolId,
  schoolName,
  initialColor,
  initialLogoUrl,
  mode,
}: {
  schoolId: string;
  schoolName: string;
  initialColor: string;
  initialLogoUrl: string | null;
  mode: "setup" | "settings";
}) {
  const [color, setColor] = useState(initialColor);
  const [currentLogo, setCurrentLogo] = useState(initialLogoUrl);
  const [picked, setPicked] = useState<Picked | null>(null);
  const [removeLogo, setRemoveLogo] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => () => { if (picked) URL.revokeObjectURL(picked.url); }, [picked]);

  const valid = isHex(color);
  const readable = valid ? ensureReadable(color) : DEFAULT_BRAND;
  const adjusted = valid && readable !== color.toUpperCase();
  const shownLogo = picked ? picked.url : removeLogo ? null : currentLogo;
  const previewVars = brandVars(valid ? color : DEFAULT_BRAND) as CSSProperties;

  async function handleFile(file?: File) {
    if (!file) return;
    if (!TYPES.includes(file.type)) {
      toast.error("Please choose a PNG, JPG or WebP image.");
      return;
    }
    if (file.size > MAX_INPUT) {
      toast.error("That image is larger than 5 MB.");
      return;
    }
    setPreparing(true);
    try {
      const blob = await optimiseLogo(file);
      setPicked({ blob, url: URL.createObjectURL(blob), from: file.size });
      setRemoveLogo(false);
    } catch {
      toast.error("We could not prepare that image. Try a different one or another browser.");
    } finally {
      setPreparing(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  async function handleSave() {
    if (saving) return;
    if (!valid) {
      toast.error("Enter a valid colour, like #0D9488.");
      return;
    }
    setSaving(true);
    let uploaded: string | null = null;
    const storage = createClient().storage.from("school-logos");

    try {
      if (picked) {
        const path = `${schoolId}/logo-${Date.now()}.webp`;
        const { error } = await storage.upload(path, picked.blob, {
          contentType: "image/webp",
          cacheControl: "31536000",
        });
        if (error) throw error;
        uploaded = path;
      }

      const result = await saveBranding({
        color,
        logoPath: uploaded,
        removeLogo: removeLogo && !picked,
      });
      if (!result.success) {
        if (uploaded) await storage.remove([uploaded]);
        toast.error(result.error);
        return;
      }

      toast.success("Branding saved");
      setColor(result.color);
      setCurrentLogo(result.logoUrl);
      setPicked(null);
      setRemoveLogo(false);
      if (mode === "setup") router.push("/setup-account");
      else router.refresh();
    } catch {
      if (uploaded) await storage.remove([uploaded]).catch(() => undefined);
      toast.error("Could not save your branding. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const busy = saving || preparing;
  const optimised = picked ? `Optimised: ${size(picked.from)} \u2192 ${size(picked.blob.size)}` : "";

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold text-slate-900">School logo</h2>
        <p className="mt-1 text-sm text-slate-500">PNG, JPG or WebP up to 5 MB. We shrink it so pages load fast.</p>

        <div className="mt-5 flex items-center gap-4">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-dashed border-slate-300 bg-slate-50">
            {shownLogo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={shownLogo} alt="Logo preview" className="h-full w-full object-contain" />
            ) : (
              <ImagePlus size={28} className="text-slate-300" aria-hidden />
            )}
          </div>

          <div className="min-w-0 space-y-2">
            <input ref={fileInput} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" aria-label="Choose logo file" onChange={(e) => handleFile(e.target.files?.[0])} />
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={busy} onClick={() => fileInput.current?.click()} className="cursor-pointer rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                {preparing ? "Preparing..." : shownLogo ? "Replace logo" : "Upload logo"}
              </button>
              {shownLogo && (
                <button type="button" disabled={busy} onClick={() => { setPicked(null); setRemoveLogo(true); }} className="flex cursor-pointer items-center gap-1 rounded-xl px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50">
                  <Trash2 size={14} aria-hidden /> Remove
                </button>
              )}
            </div>
            {picked && <p className="text-xs text-slate-500">{optimised}</p>}
            {removeLogo && <p className="text-xs text-slate-500">The logo will be removed when you save.</p>}
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold text-slate-900">School colour</h2>
        <p className="mt-1 text-sm text-slate-500">Used for buttons, highlights and shadows with white text.</p>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <input type="color" aria-label="Pick a colour" value={valid ? color : DEFAULT_BRAND} onChange={(e) => setColor(e.target.value.toUpperCase())} className="h-11 w-14 cursor-pointer rounded-lg border border-slate-300 bg-white p-1" />
          <input aria-label="Colour code" value={color} onChange={(e) => setColor(e.target.value.startsWith("#") ? e.target.value : `#${e.target.value}`)} maxLength={7} placeholder="#4338CA" aria-invalid={!valid} className="w-32 rounded-lg border border-slate-300 px-3 py-2.5 font-mono text-sm uppercase outline-none focus:border-slate-500 aria-invalid:border-red-500" />
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {SWATCHES.map((swatch) => (
            <button key={swatch} type="button" aria-label={`Use ${swatch}`} aria-pressed={color.toUpperCase() === swatch} onClick={() => setColor(swatch)} style={{ backgroundColor: swatch }} className={`h-8 w-8 cursor-pointer rounded-full ring-offset-2 ${color.toUpperCase() === swatch ? "ring-2 ring-slate-900" : ""}`} />
          ))}
        </div>

        {!valid && <p role="alert" className="mt-3 text-sm text-red-500">Enter a colour like #0D9488.</p>}
        {adjusted && <p className="mt-3 text-sm text-slate-500">We will use {readable}, a slightly darker shade, so white text stays easy to read.</p>}
      </section>

      <section style={previewVars} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold text-slate-900">Preview</h2>
        <div className="mt-4 flex items-center gap-3 rounded-xl border border-slate-200 p-3">
          <SchoolMark name={schoolName} logo={shownLogo} size={40} />
          <p className="truncate font-semibold text-slate-900">{schoolName}</p>
        </div>
        <button type="button" tabIndex={-1} className="mt-4 rounded-xl bg-[var(--brand)] px-5 py-3 text-sm font-medium text-white shadow-[0_8px_20px_var(--brand-shadow)]">
          Sample button
        </button>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row">
        <button type="button" onClick={handleSave} disabled={busy} className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 font-medium text-white hover:bg-slate-800 disabled:opacity-50">
          {saving && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />}
          {saving ? "Saving..." : mode === "setup" ? "Save and continue" : "Save branding"}
        </button>
        {mode === "setup" && (
          <Link href="/setup-account" className="flex items-center justify-center rounded-xl border border-slate-300 px-6 py-3 font-medium text-slate-700 hover:bg-slate-50">
            Skip for now
          </Link>
        )}
      </div>
    </div>
  );
}
