"use server";

import { createClient as createBasicClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/app/lib/supabase/admin";
import { createClient } from "@/app/lib/supabase/server";
import { passwordProblem } from "@/app/lib/passwords";

const fail = (error: string) => ({ success: false as const, error });

// A signed-in person changes their own password after proving they know the current one
export async function changeOwnPassword(input: { current: string; next: string; confirm: string }) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user || !user.email) return fail("Please log in again.");

    const current = String(input.current ?? "");
    const next = String(input.next ?? "");
    if (!current) return fail("Enter your current password.");
    const problem = passwordProblem(next);
    if (problem) return fail(problem);
    if (next !== input.confirm) return fail("The new passwords do not match.");
    if (next === current) return fail("Choose a password different from your current one.");

    // Check the current password with a throwaway client so this session is not touched
    const checker = createBasicClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } }
    );
    const { error: checkError } = await checker.auth.signInWithPassword({ email: user.email, password: current });
    if (checkError) return fail("Your current password is incorrect.");

    const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(user.id, { password: next });
    if (updateError) {
      console.error("Password change failed", updateError.message);
      return fail("Could not change your password. Please try again.");
    }

    // The temporary-password requirement ends here, for whichever kind of account this is
    await supabaseAdmin.from("teachers").update({ must_change_password: false }).eq("id", user.id);
    await supabaseAdmin.from("students").update({ must_change_password: false }).eq("id", user.id);

    return { success: true as const };
  } catch (error) {
    console.error("changeOwnPassword failed", error);
    return fail("Something went wrong. Please try again.");
  }
}
