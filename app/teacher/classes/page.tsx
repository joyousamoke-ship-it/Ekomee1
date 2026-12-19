import { createClient } from "@/app/lib/supabase/server";
import { requirePortal } from "@/app/lib/db/role";
import { TeacherFrame } from "@/app/components/portal/frames";
import { Card, Chips } from "@/app/components/portal/ui";

export const metadata = { title: "My Classes" };

export default async function TeacherClasses() {
  await requirePortal("teacher");
  const supabase = await createClient();
  const [teaching, students] = await Promise.all([supabase.rpc("my_teaching"), supabase.rpc("my_students")]);
  if (teaching.error || students.error) throw new Error("Could not load your classes.");

  const classes = (teaching.data ?? []) as { class_name: string; subjects: string[] }[];
  const counts = new Map<string, number>();
  for (const s of (students.data ?? []) as { class_name: string }[]) {
    const key = s.class_name.toLowerCase();
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return (
    <TeacherFrame>
      <h1 className="text-2xl font-bold">My Classes</h1>
      {classes.length === 0 ? (
        <Card title="No classes yet">
          <p className="text-sm text-slate-500">Your school has not assigned you to a class yet.</p>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {classes.map((item) => (
            <Card key={item.class_name} title={item.class_name}>
              <p className="mb-3 text-sm text-slate-500">
                {counts.get(item.class_name.toLowerCase()) ?? 0} active students
              </p>
              <Chips items={item.subjects} empty="No subjects assigned." />
            </Card>
          ))}
        </div>
      )}
    </TeacherFrame>
  );
}
