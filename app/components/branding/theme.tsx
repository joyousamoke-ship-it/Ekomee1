import { brandCss } from "@/app/lib/branding";

// Sets the school's colour for everything rendered while this layout is on screen,
// including dialogs, which render outside the page container.
export function BrandTheme({ color }: { color?: string | null }) {
  return <style dangerouslySetInnerHTML={{ __html: brandCss(color) }} />;
}
