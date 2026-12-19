"use server";

import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "@/app/lib/supabase/admin";
import { createClient } from "@/app/lib/supabase/server";
import { resolveAssignments, validateTeacherFields, type Assignment, type TeacherFields } from "@/app/lib/teachers";

const fail = (error: string) => ({ success: false as const, error });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// The school always comes from the verified session, never from the browser.
// RLS and column permissions in the database enforce the same rule again.
async function requireSchool() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: school } = await supabase.from("schools").select("id").eq("id", user.id).maybeSingle();
  return school ? { supabase, schoolId: school.id as string } : null;
}

function refresh(id: string) {
  revalidatePath("/dashboard/teachers");
  revalidatePath(`/dashboard/teachers/${id}`);
  revalidatePath("/dashboard");
}

export async function updateTeacher(input: TeacherFields & { id: string }) {
  try {
    const ctx = await requireSchool();
    if (!ctx) return fail("You are not allowed to do that.");
    if (!UUID.test(input.id)) return fail("Teacher not found.");
    const fields = validateTeacherFields(input);
    if (!fields.ok) return fail(fields.error);

    const { data, error } = await ctx.supabase
      .from("teachers")
      .update(fields.value)
      .eq("id", input.id)
      .eq("school_id", ctx.schoolId)
      .select("id");
    if (error) {
      console.error("updateTeacher failed", error);
      return fail("Could not save the changes. Please try again.");
    }
    if (!data?.length) return fail("Teacher not found.");
    refresh(input.id);
    return { success: true as const };
  } catch (error) {
    console.error("updateTeacher failed", error);
    return fail("Something went wrong. Please try again.");
  }
}

// Deactivating also blocks the teacher's login. Nothing is ever deleted.
export async function setTeacherStatus(input: { id: string; status: "active" | "inactive" }) {
  try {
    const ctx = await requireSchool();
    if (!ctx) return fail("You are not allowed to do that.");
    if (!UUID.test(input.id)) return fail("Teacher not found.");
    if (!["active", "inactive"].includes(input.status)) return fail("Invalid status.");

    const { data, error } = await ctx.supabase
      .from("teachers")
      .update({ status: input.status })
      .eq("id", input.id)
      .eq("school_id", ctx.schoolId)
      .select("id");
    if (error) {
      console.error("setTeacherStatus failed", error);
      return fail("Could not update the teacher. Please try again.");
    }
    // Ownership is proven by the row above, so the privileged call is safe
    if (!data?.length) return fail("Teacher not found.");

    const { error: banError } = await supabaseAdmin.auth.admin.updateUserById(input.id, {
      ban_duration: input.status === "inactive" ? "876000h" : "none",
    });
    if (banError) {
      console.error("Login update failed", banError);
      await ctx.supabase
        .from("teachers")
        .update({ status: input.status === "inactive" ? "active" : "inactive" })
        .eq("id", input.id)
        .eq("school_id", ctx.schoolId);
      return fail("Could not update the teacher's login. Nothing was changed.");
    }
    refresh(input.id);
    return { success: true as const };
  } catch (error) {
    console.error("setTeacherStatus failed", error);
    return fail("Something went wrong. Please try again.");
  }
}

// Replaces a teacher's classes and subjects. New and changed rows are saved before
// removed ones are deleted, so a failure never leaves a teacher with nothing.
export async function saveTeacherAssignments(input: { id: string; assignments: Assignment[] }) {
  try {
    const ctx = await requireSchool();
    if (!ctx) return fail("You are not allowed to do that.");
    if (!UUID.test(input.id)) return fail("Teacher not found.");

    const { data: teacher } = await ctx.supabase
      .from("teachers")
      .select("id")
      .eq("id", input.id)
      .eq("school_id", ctx.schoolId)
      .maybeSingle();
    if (!teacher) return fail("Teacher not found.");

    const resolved = await resolveAssignments(ctx.supabase, ctx.schoolId, input.assignments);
    if (!resolved.ok) return fail(resolved.error);

    const { data: existing, error: existingError } = await ctx.supabase
      .from("teacher_classes")
      .select("class_id")
      .eq("teacher_id", input.id);
    if (existingError) return fail("Could not load current assignments. Please try again.");
    const current = new Set((existing ?? []).map((row) => row.class_id as string));
    const wanted = new Set(resolved.rows.map((row) => row.class_id));

    const additions = resolved.rows.filter((row) => !current.has(row.class_id));
    if (additions.length > 0) {
      const { error } = await ctx.supabase
        .from("teacher_classes")
        .insert(additions.map((row) => ({ ...row, teacher_id: input.id, school_id: ctx.schoolId })));
      if (error) throw error;
    }
    for (const row of resolved.rows.filter((r) => current.has(r.class_id))) {
      const { error } = await ctx.supabase
        .from("teacher_classes")
        .update({ subjects: row.subjects })
        .eq("teacher_id", input.id)
        .eq("class_id", row.class_id);
      if (error) throw error;
    }
    const removed = [...current].filter((classId) => !wanted.has(classId));
    if (removed.length > 0) {
      const { error } = await ctx.supabase
        .from("teacher_classes")
        .delete()
        .eq("teacher_id", input.id)
        .in("class_id", removed);
      if (error) throw error;
    }

    refresh(input.id);
    return { success: true as const };
  } catch (error) {
    console.error("saveTeacherAssignments failed", error);
    return fail("Could not save the assignments. Please try again.");
  }
}
