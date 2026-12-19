import { createClient } from "@/app/lib/supabase/server";
import { requirePortal } from "@/app/lib/db/role";
import { TeacherFrame } from "@/app/components/portal/frames";
import { Card, Chips } from "@/app/components/portal/ui";

export const metadata = { title: "Dashboard" };

export default async function TeacherDashboard() {
  const { user } = await requirePortal("teacher");
  const supabase = await createClient();
  const [profile, teaching, students] = await Promise.all([
    supabase.from("teachers").select("full_name").eq("id", user.id).single(),
    supabase.rpc("my_teaching"),
    supabase.rpc("my_students"),
  ]);
  if (profile.error || teaching.error || students.error) throw new Error("Could not load your page.");

  const classes = (teaching.data ?? []) as { class_name: string; subjects: string[] }[];
  const subjectCount = new Set(classes.flatMap((c) => c.subjects)).size;
  const stats = [
    { label: "Classes", value: classes.length },
    { label: "Subjects", value: subjectCount },
    { label: "Students", value: (students.data ?? []).length },
  ];

  return (
    <TeacherFrame>
      <div>
        <h1 className="text-2xl font-bold">Welcome, {profile.data.full_name}</h1>
        <p className="mt-1 text-slate-500">Your classes and subjects at a glance.</p>
      </div>

      <section className="grid grid-cols-3 gap-3">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-sm text-slate-500">{stat.label}</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{stat.value}</p>
          </div>
        ))}
      </section>

      <Card title="Your classes">
        {classes.length === 0 ? (
          <p className="text-sm text-slate-500">You have not been assigned to a class yet.</p>
        ) : (
          <ul className="space-y-3">
            {classes.map((item) => (
              <li key={item.class_name} className="rounded-2xl border border-slate-200 p-4">
                <p className="mb-3 font-semibold">{item.class_name}</p>
                <Chips items={item.subjects} empty="No subjects assigned." />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </TeacherFrame>
  );
}
