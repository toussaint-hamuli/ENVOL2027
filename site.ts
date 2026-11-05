import { useQuery } from "@tanstack/react-query";
import { API_BASE } from "./queryClient";
import type { SiteSettings, Slide } from "@shared/schema";

export function img(src?: string | null) {
  if (!src) return "";
  if (src.startsWith("/api/")) return `${API_BASE}${src}`;
  return src;
}
export function smImg(src: string) {
  // seeded hero images have a lighter mobile variant
  return /^images\/hero\d\.webp$/.test(src) ? src.replace(".webp", "-sm.webp") : img(src);
}

export function useSite() {
  return useQuery<{ settings: SiteSettings; slides: Slide[] }>({ queryKey: ["/api/public/site"] });
}

const MONTHS = ["JAN", "FÃ‰V", "MAR", "AVR", "MAI", "JUIN", "JUIL", "AOÃ›T", "SEPT", "OCT", "NOV", "DÃ‰C"];
export function dateBadge(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m) return { day: "", month: "", year: "" };
  return { day: String(d).padStart(2, "0"), month: MONTHS[m - 1], year: String(y) };
}
export function longDate(iso: string) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}
export function relTime(t: number) {
  const s = Math.max(1, Math.round((Date.now() - t) / 1000));
  if (s < 60) return "Ã  l'instant";
  const m = Math.round(s / 60); if (m < 60) return `il y a ${m} min`;
  const h = Math.round(m / 60); if (h < 24) return `il y a ${h} h`;
  const d = Math.round(h / 24); if (d < 30) return `il y a ${d} j`;
  const mo = Math.round(d / 30); if (mo < 12) return `il y a ${mo} mois`;
  return `il y a ${Math.round(mo / 12)} an(s)`;
}
export function waLink(num: string, text = "") {
  const n = num.replace(/[^0-9]/g, "");
  return `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
export const ext = { target: "_blank", rel: "noopener noreferrer" } as const;

// Resize + convert an image to WebP in the browser (max 1920x1080 by default)
export async function compressImage(file: File, maxW = 1920, maxH = 1080, quality = 0.78): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const im = new Image();
    im.src = url;
    await im.decode();
    const r = Math.min(1, maxW / im.naturalWidth, maxH / im.naturalHeight);
    const w = Math.round(im.naturalWidth * r), h = Math.round(im.naturalHeight * r);
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    c.getContext("2d")!.drawImage(im, 0, 0, w, h);
    let out = c.toDataURL("image/webp", quality);
    if (!out.startsWith("data:image/webp")) out = c.toDataURL("image/jpeg", quality);
    return out;
  } finally {
    URL.revokeObjectURL(url);
  }
}