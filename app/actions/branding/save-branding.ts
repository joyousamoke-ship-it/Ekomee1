"use server";

import { createClient } from "@/app/lib/supabase/server";
import { ensureReadable, isHex, logoUrl } from "@/app/lib/branding";

type SaveBrandingParams = {
  color: string;
  logoPath?: string | null;
  removeLogo?: boolean;
};

const fail = (error: string) => ({ success: false as const, error });

export async function saveBranding({ color, logoPath, removeLogo }: SaveBrandingParams) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return fail("Please log in again.");

    const { data: school } = await supabase
      .from("schools")
      .select("id, logo_path")
      .eq("id", user.id)
      .maybeSingle();
    if (!school) return fail("You are not allowed to change branding.");

    if (!isHex(color)) return fail("Enter a valid colour, like #0D9488.");
    const brandColor = ensureReadable(color);

    const update: { brand_color: string; logo_path?: string | null } = { brand_color: brandColor };
    if (logoPath) {
      // The file must be one of this school's own logos
      if (!new RegExp(`^${school.id}/logo-\\d+\\.webp$`).test(logoPath)) {
        return fail("That logo could not be used.");
      }
      update.logo_path = logoPath;
    } else if (removeLogo) {
      update.logo_path = null;
    }

    const { error } = await supabase.from("schools").update(update).eq("id", school.id);
    if (error) {
      console.error("Save branding failed", error);
      return fail("Could not save your branding. Please try again.");
    }

    // Delete the previous logo file once it is no longer used
    if ("logo_path" in update && school.logo_path && school.logo_path !== update.logo_path) {
      const { error: removeError } = await supabase.storage
        .from("school-logos")
        .remove([school.logo_path]);
      if (removeError) console.error("Old logo cleanup failed", removeError);
    }

    return {
      success: true as const,
      color: brandColor,
      logoUrl: logoUrl("logo_path" in update ? update.logo_path : school.logo_path),
    };
  } catch (error) {
    console.error("saveBranding failed", error);
    return fail("Something went wrong. Please try again.");
  }
}
