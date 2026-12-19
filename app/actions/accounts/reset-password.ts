"use server";

import { randomInt } from "node:crypto";
import { supabaseAdmin } from "@/app/lib/supabase/admin";
import { createClient } from "@/app/lib/supabase/server";
import { passwordProblem } from "@/app/lib/passwords";

const fail = (error: string) => ({ success: false as const, error });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// 12 characters with every required kind, no look-alike characters, from a secure random source
function generateTemporaryPassword() {
  const sets = ["ABCDEFGHJKLMNPQRSTUVWXYZ", "abcdefghijkmnpqrstuvwxyz", "23456789", "!@#$%&*?"];
  const all = sets.join("");
  const chars = sets.map((set) => set[randomInt(set.length)]);
  while (chars.length < 12) chars.push(all[randomInt(all.length)]);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

// Only the school that owns the account can reset it. The password is returned once
// to the administrator and never stored anywhere else.
export async function resetAccountPassword(input: {
  kind: "student" | "teacher";
  id: string;
  password?: string;
}) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return fail("Please log in again.");
    const { data: school } = await supabase.from("schools").select("id").eq("id", user.id).maybeSingle();
    if (!school) return fail("You are not allowed to do that.");

    if (!UUID.test(input.id) || !["student", "teacher"].includes(input.kind)) return fail("Account not found.");
    const table = input.kind === "student" ? "students" : "teachers";

    // Ownership: the row must belong to this school (RLS checks it again)
    const { data: account, error: accountError } = await supabase
      .from(table)
      .select("id")
      .eq("id", input.id)
      .eq("school_id", school.id)
      .maybeSingle();
    if (accountError) return fail("Could not check the account. Please try again.");
    if (!account) return fail("Account not found.");

    const manual = typeof input.password === "string" && input.password.length > 0;
    if (manual) {
      const problem = passwordProblem(input.password as string);
      if (problem) return fail(problem);
    }
    const password = manual ? (input.password as string) : generateTemporaryPassword();

    // Require a new password at next login first, so a failure below cannot leave a reset account unflagged
    const { error: flagError } = await supabaseAdmin.from(table).update({ must_change_password: true }).eq("id", input.id);
    if (flagError) {
      console.error("Flag update failed", flagError);
      return fail("Could not reset the password. Nothing was changed.");
    }

    const { error: passwordError } = await supabaseAdmin.auth.admin.updateUserById(input.id, { password });
    if (passwordError) {
      console.error("Password reset failed", passwordError.message);
      await supabaseAdmin.from(table).update({ must_change_password: false }).eq("id", input.id);
      return fail("Could not reset the password. Nothing was changed.");
    }

    return { success: true as const, password, generated: !manual };
  } catch (error) {
    console.error("resetAccountPassword failed", error);
    return fail("Something went wrong. Please try again.");
  }
}
