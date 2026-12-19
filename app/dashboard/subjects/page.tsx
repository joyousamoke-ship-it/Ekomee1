import Link from "next/link";
import { redirect } from "next/navigation";
import { BookOpen, Library, Search, Users } from "lucide-react";
import { createClient } from "@/app/lib/supabase/server";
import { getSchool } from "@/app/lib/db/schooldata";
import { Chips } from "@/app/components/portal/ui";
import { AddClassButton, AddSubjectButton } from "@/app/components/dashboard/subject/add-buttons";
import { ClassSubjectsButton } from "@/app/components/dashboard/subject/checklist-dialogs";

export const metadata = { title: "Subjects" };

type Search = { q?: string; view?: string };

const natural = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true });

export default async function SubjectsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const view = sp.view === "classes" ? "classes" : "subjects";
  const q = (sp.q ?? "").trim().slice(0, 60);

  const school = await getSchool();
  if (!school) redirect("/no-access");

  const supabase = await createClient();
  const [subjectsRes, classesRes, linksRes, teachingRes] = await Promise.all([
    supabase.from("subjects").select("id, subject_name").eq("school_id", school.id),
    supabase.from("classes").select("id, class_name, level, stream").eq("school_id", school.id),
    supabase.from("class_subjects").select("class_id, subject_id"),
    supabase.from("teacher_classes").select("teacher_id, subjects").eq("school_id", school.id),
  ]);
  if (subjectsRes.error || classesRes.error || linksRes.error || teachingRes.error) {
    throw new Error("Could not load subjects.");
  }

  const subjects = (subjectsRes.data ?? []).sort((a, b) => a.subject_name.localeCompare(b.subject_name));
  const classes = (classesRes.data ?? []).sort((a, b) => natural(a.class_name, b.class_name));
  const links = linksRes.data ?? [];
  const className = new Map(classes.map((c) => [c.id as string, c.class_name as string]));
  const subjectName = new Map(subjects.map((s) => [s.id as string, s.subject_name as string]));

  const classesBySubject = new Map<string, string[]>();
  const subjectsByClass = new Map<string, string[]>();
  for (const link of links) {
    const cName = className.get(link.class_id);
    const sName = subjectName.get(link.subject_id);
    if (!cName || !sName) continue;
    classesBySubject.set(link.subject_id, [...(classesBySubject.get(link.subject_id) ?? []), cName]);
    subjectsByClass.set(link.class_id, [...(subjectsByClass.get(link.class_id) ?? []), link.subject_id]);
  }

  const teachersBySubject = new Map<string, Set<string>>();
  let assignments = 0;
  for (const row of teachingRes.data ?? []) {
    for (const name of row.subjects as string[]) {
      assignments += 1;
      teachersBySubject.set(name, (teachersBySubject.get(name) ?? new Set()).add(row.teacher_id as string));
    }
  }

  const cards = [
    { title: "Subjects", value: subjects.length, icon: Library },
    { title: "Classes offering subjects", value: new Set(links.map((l) => l.class_id)).size, icon: BookOpen },
    { title: "Teacher-subject assignments", value: assignments, icon: Users },
  ];

  const shown = q ? subjects.filter((s) => s.subject_name.toLowerCase().includes(q.toLowerCase())) : subjects;
  const tab = (name: "subjects" | "classes", label: string) => (
    <Link
      href={`/dashboard/subjects${name === "classes" ? "?view=classes" : ""}`}
      aria-current={view === name ? "page" : undefined}
      className={`rounded-xl px-4 py-2 text-sm font-medium ${view === name ? "bg-[var(--brand-soft,#eef2ff)] text-[var(--brand,#4338ca)]" : "text-slate-600 hover:bg-slate-100"}`}
    >
      {label}
    </Link>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Subjects</h1>
          <p className="mt-1 text-slate-500">Add subjects once, offer them in classes, and say who teaches them.</p>
        </div>
        {view === "classes" ? <AddClassButton /> : <AddSubjectButton />}
      </div>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-6">
        {cards.map(({ title, value, icon: Icon }) => (
          <div key={title} className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--brand-soft,#eef2ff)]">
              <Icon size={20} className="text-[var(--brand,#4338ca)]" aria-hidden />
            </div>
            <h2 className="mt-3 text-sm text-slate-500">{title}</h2>
            <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
          </div>
        ))}
      </section>

      <nav aria-label="Subjects views" className="flex gap-2">
        {tab("subjects", `Subjects (${subjects.length})`)}
        {tab("classes", `Classes (${classes.length})`)}
      </nav>

      {view === "subjects" ? (
        subjects.length === 0 ? (
          <div className="flex flex-col items-center rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--brand-soft,#eef2ff)]">
              <Library size={26} className="text-[var(--brand,#4338ca)]" aria-hidden />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-slate-900">No subjects yet</h2>
            <p className="mt-1 max-w-sm text-sm text-slate-500">Add your first subject, then choose the classes that take it.</p>
          </div>
        ) : (
          <section className="space-y-4">
            <form method="get" role="search" className="flex gap-2">
              <div className="relative min-w-0 flex-1">
                <Search size={18} aria-hidden className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input name="q" defaultValue={q} aria-label="Search subjects" placeholder="Search subjects" className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm outline-none placeholder:text-slate-400 focus:border-[var(--brand,#4338ca)] focus:ring-2 focus:ring-[var(--brand-soft,#c7d2fe)]" />
              </div>
              <button type="submit" className="cursor-pointer rounded-xl bg-slate-900 px-5 text-sm font-medium text-white hover:bg-slate-800">Search</button>
              {q && <Link href="/dashboard/subjects" className="flex items-center rounded-xl border border-slate-300 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50">Clear</Link>}
            </form>

            {shown.length === 0 ? (
              <p className="rounded-3xl border border-slate-200 bg-white py-12 text-center text-sm text-slate-500">No subjects match your search.</p>
            ) : (
              <ul className="grid gap-4 md:grid-cols-2">
                {shown.map((s) => {
                  const offered = (classesBySubject.get(s.id) ?? []).sort(natural);
                  const teacherCount = teachersBySubject.get(s.subject_name)?.size ?? 0;
                  return (
                    <li key={s.id}>
                      <Link href={`/dashboard/subjects/${s.id}`} className="block h-full rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
                        <div className="flex items-start justify-between gap-3">
                          <h2 className="font-semibold text-slate-900">{s.subject_name}</h2>
                          <span className="shrink-0 text-sm text-slate-500">{teacherCount} {teacherCount === 1 ? "teacher" : "teachers"}</span>
                        </div>
                        <div className="mt-3">
                          <Chips items={offered.slice(0, 5)} empty="Not offered in any class yet" />
                          {offered.length > 5 && <p className="mt-2 text-xs text-slate-500">{`+${offered.length - 5} more classes`}</p>}
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )
      ) : classes.length === 0 ? (
        <div className="flex flex-col items-center rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <h2 className="text-lg font-semibold text-slate-900">No classes yet</h2>
          <p className="mt-1 max-w-sm text-sm text-slate-500">Add a class, with an optional stream such as Science or Arts.</p>
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {classes.map((c) => {
            const ids = subjectsByClass.get(c.id) ?? [];
            const names = ids.map((id) => subjectName.get(id) as string).sort();
            return (
              <li key={c.id} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-semibold text-slate-900">{c.class_name}</h2>
                    {(c.level || c.stream) && <p className="text-xs text-slate-500">{[c.level, c.stream].filter(Boolean).join(" \u00b7 ")}</p>}
                  </div>
                  <ClassSubjectsButton classId={c.id} className={c.class_name} subjects={subjects.map((s) => ({ id: s.id, label: s.subject_name }))} selected={ids} />
                </div>
                <div className="mt-3"><Chips items={names} empty="No subjects yet" /></div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
