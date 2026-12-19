import { createClient } from "@/app/lib/supabase/server";
import { requirePortal } from "@/app/lib/db/role";
import { TeacherFrame } from "@/app/components/portal/frames";
import { Card } from "@/app/components/portal/ui";

export const metadata = { title: "Students" };

type Row = { full_name: string; student_id: string; class_name: string; gender: string | null };

export default async function TeacherStudents() {
  await requirePortal("teacher");
  const supabase = await createClient();
  const students = await supabase.rpc("my_students");
  if (students.error) throw new Error("Could not load your students.");

  const byClass = new Map<string, Row[]>();
  for (const s of (students.data ?? []) as Row[]) byClass.set(s.class_name, [...(byClass.get(s.class_name) ?? []), s]);
  const groups = [...byClass.entries()].sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }));

  return (
    <TeacherFrame>
      <div>
        <h1 className="text-2xl font-bold">Students</h1>
        <p className="mt-1 text-slate-500">Active students in the classes you teach.</p>
      </div>
      {groups.length === 0 ? (
        <Card title="No students yet">
          <p className="text-sm text-slate-500">Students appear here once you are assigned to a class that has students.</p>
        </Card>
      ) : (
        groups.map(([className, rows]) => (
          <Card key={className} title={`${className} (${rows.length})`}>
            <ul className="divide-y divide-slate-100">
              {rows.map((s) => (
                <li key={s.student_id} className="flex items-center justify-between gap-3 py-3">
                  <span className="min-w-0 truncate font-medium text-slate-900">{s.full_name}</span>
                  <span className="shrink-0 font-mono text-xs text-slate-500">{s.student_id}</span>
                </li>
              ))}
            </ul>
          </Card>
        ))
      )}
    </TeacherFrame>
  );
}
