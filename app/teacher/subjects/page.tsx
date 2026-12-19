import { createClient } from "@/app/lib/supabase/server";
import { requirePortal } from "@/app/lib/db/role";
import { TeacherFrame } from "@/app/components/portal/frames";
import { Card, Chips } from "@/app/components/portal/ui";

export const metadata = { title: "My Subjects" };

export default async function TeacherSubjects() {
  await requirePortal("teacher");
  const supabase = await createClient();
  const teaching = await supabase.rpc("my_teaching");
  if (teaching.error) throw new Error("Could not load your subjects.");

  const bySubject = new Map<string, string[]>();
  for (const item of (teaching.data ?? []) as { class_name: string; subjects: string[] }[]) {
    for (const subject of item.subjects) bySubject.set(subject, [...(bySubject.get(subject) ?? []), item.class_name]);
  }
  const subjects = [...bySubject.entries()].sort(([a], [b]) => a.localeCompare(b));

  return (
    <TeacherFrame>
      <h1 className="text-2xl font-bold">My Subjects</h1>
      {subjects.length === 0 ? (
        <Card title="No subjects yet">
          <p className="text-sm text-slate-500">Your school has not assigned you any subjects yet.</p>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {subjects.map(([subject, classNames]) => (
            <Card key={subject} title={subject}>
              <p className="mb-3 text-sm text-slate-500">Taught in</p>
              <Chips items={classNames} empty="" />
            </Card>
          ))}
        </div>
      )}
    </TeacherFrame>
  );
}
