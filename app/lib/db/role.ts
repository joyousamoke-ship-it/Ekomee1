import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/app/lib/supabase/server";

export type Role = "school" | "teacher" | "student";

const roleHome: Record<Role, string> = {
  school: "/dashboard",
  teacher: "/teacher",
  student: "/student",
};

export const homeFor = (role: Role | null) => (role ? roleHome[role] : "/no-access");

// The role is decided by which table holds the user, never by editable metadata.
// RLS lets each person see only their own row, so this cannot be spoofed.
// Deactivated teachers and students have no role, so they cannot use the portals.
// cache() means layouts, metadata and pages share one lookup per request.
export const getRole = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { user: null, role: null as Role | null, mustChange: false };

  const [school, teacher, student] = await Promise.all([
    supabase.from("schools").select("id").eq("id", user.id).maybeSingle(),
    supabase.from("teachers").select("id, status, must_change_password").eq("id", user.id).maybeSingle(),
    supabase.from("students").select("id, status, must_change_password").eq("id", user.id).maybeSingle(),
  ]);
  if (school.error || teacher.error || student.error) {
    throw new Error("Could not check your account.");
  }

  const role: Role | null = school.data
    ? "school"
    : teacher.data?.status === "active"
      ? "teacher"
      : student.data?.status === "active"
        ? "student"
        : null;
  const mustChange =
    role === "teacher"
      ? !!teacher.data?.must_change_password
      : role === "student"
        ? !!student.data?.must_change_password
        : false;
  return { user, role, mustChange };
});

// Guards a teacher or student page. A person with a temporary password is sent to
// Settings until they choose their own.
export async function requirePortal(expected: "teacher" | "student", options?: { allowForced?: boolean }) {
  const { user, role, mustChange } = await getRole();
  if (!user) redirect("/login");
  if (role !== expected) redirect(homeFor(role));
  if (mustChange && !options?.allowForced) redirect(`/${expected}/settings?required=1`);
  return { user, mustChange };
}

type Brand = { school_name: string; brand_color: string; logo_path: string | null };

// The signed-in user's own school name, colour and logo, or null if unavailable
export const getBrand = cache(async (): Promise<Brand | null> => {
  try {
    const { user, role } = await getRole();
    if (!user || !role) return null;

    const supabase = await createClient();
    if (role === "school") {
      const { data } = await supabase
        .from("schools")
        .select("school_name, brand_color, logo_path")
        .eq("id", user.id)
        .maybeSingle();
      return (data as Brand | null) ?? null;
    }
    const { data } = await supabase.rpc("my_school_brand");
    return ((data as Brand[] | null)?.[0] as Brand | undefined) ?? null;
  } catch {
    return null;
  }
});

export const getSchoolName = async () => (await getBrand())?.school_name ?? null;
