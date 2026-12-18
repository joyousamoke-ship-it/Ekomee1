export const DEFAULT_BRAND = "#4338CA";

export const isHex = (value: string) => /^#[0-9A-Fa-f]{6}$/.test(value);

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHex(channels: number[]) {
  return (
    "#" +
    channels.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("").toUpperCase()
  );
}

const channel = (c: number) => {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};

export function contrastWithWhite(hex: string) {
  const [r, g, b] = rgb(hex);
  const luminance = 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
  return 1.05 / (luminance + 0.05);
}

export function darken(hex: string, amount: number) {
  const [r, g, b] = rgb(hex);
  return toHex([r * (1 - amount), g * (1 - amount), b * (1 - amount)]);
}

// Buttons pair the colour with white text, so very light colours are darkened until readable
export function ensureReadable(hex: string) {
  let color = hex.toUpperCase();
  for (let i = 0; i < 30 && contrastWithWhite(color) < 4.5; i++) {
    color = darken(color, 0.06);
  }
  return color;
}

export function brandVars(color?: string | null) {
  const base = color && isHex(color) ? ensureReadable(color) : DEFAULT_BRAND;
  const [r, g, b] = rgb(base);
  return {
    "--brand": base,
    "--brand-dark": darken(base, 0.2),
    "--brand-soft": `rgba(${r}, ${g}, ${b}, 0.1)`,
    "--brand-shadow": `rgba(${r}, ${g}, ${b}, 0.28)`,
  };
}

// Colour values are validated above, so this string is safe to inject
export const brandCss = (color?: string | null) =>
  `:root{${Object.entries(brandVars(color))
    .map(([key, value]) => `${key}:${value}`)
    .join(";")}}`;

export const logoUrl = (path?: string | null) =>
  path
    ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/school-logos/${path}`
    : null;
