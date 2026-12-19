import { createClient } from "@/app/lib/supabase/server";
import { requirePortal } from "@/app/lib/db/role";
import { formatDate } from "@/app/lib/format";
import { TeacherFrame } from "@/app/components/portal/frames";
import { Card, Detail } from "@/app/components/portal/ui";

export const metadata = { title: "Profile" };

export default async function TeacherProfile() {
  const { user } = await requirePortal("teacher");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("teachers")
    .select("full_name, email, phone, gender, dob, address, qualification, employment_date")
    .eq("id", user.id)
    .single();
  if (error) throw new Error("Could not load your profile.");

  return (
    <TeacherFrame>
      <h1 className="text-2xl font-bold">Profile</h1>
      <Card title="Personal information">
        <dl className="grid gap-4 sm:grid-cols-2">
          <Detail label="Full name" value={data.full_name} />
          <Detail label="Gender" value={data.gender ? data.gender.charAt(0).toUpperCase() + data.gender.slice(1) : null} />
          <Detail label="Date of birth" value={formatDate(data.dob)} />
          <Detail label="Residential address" value={data.address} />
        </dl>
      </Card>
      <Card title="Contact and employment">
        <dl className="grid gap-4 sm:grid-cols-2">
          <Detail label="Email" value={data.email} />
          <Detail label="Phone number" value={data.phone} />
          <Detail label="Employment date" value={formatDate(data.employment_date)} />
          <Detail label="Qualification" value={data.qualification} />
        </dl>
        <p className="mt-4 text-xs text-slate-500">To change these details, ask your school administrator.</p>
      </Card>
    </TeacherFrame>
  );
}
