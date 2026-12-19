import { requirePortal } from "@/app/lib/db/role";
import { TeacherFrame } from "@/app/components/portal/frames";
import { ChangePasswordForm } from "@/app/components/portal/change-password-form";
import { Card } from "@/app/components/portal/ui";

export const metadata = { title: "Settings" };

export default async function TeacherSettings() {
  const { mustChange } = await requirePortal("teacher", { allowForced: true });

  return (
    <TeacherFrame allowForced>
      <h1 className="text-2xl font-bold">Settings</h1>
      {mustChange && (
        <p role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          You are using a temporary password. Choose your own password to continue.
        </p>
      )}
      <Card title="Change password">
        <ChangePasswordForm home="/teacher" required={mustChange} />
      </Card>
      <p className="text-sm text-slate-500">Forgot your password? Ask your school administrator to reset it.</p>
    </TeacherFrame>
  );
}
