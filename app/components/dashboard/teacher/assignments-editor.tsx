"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ClassSelect } from "../classselect";
import { Field } from "../field";
import { createClient } from "@/app/lib/client";

export type SchoolClass = { name: string; subjects: string[] };
export type Assignment = { className: string; subjects: string[] };

// Loads the school's classes with the subjects taught in each (RLS limits this to the school)
export function useSchoolClasses(schoolId: string) {
  const [classes, setClasses] = useState<SchoolClass[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    async function load() {
      const { data, error } = await createClient()
        .from("classes")
        .select("class_name, class_subjects(subjects(subject_name))")
        .eq("school_id", schoolId);
      if (error) throw error;
      setClasses(
        (data as any[])
          .map((c) => ({
            name: c.class_name as string,
            subjects: c.class_subjects
              .map((row: any) => row.subjects?.subject_name)
              .filter(Boolean)
              .sort(),
          }))
          .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
      );
    }
    load().catch(() => setError(true));
  }, [schoolId]);

  return { classes, error };
}

export function AssignmentsEditor({
  classes,
  error,
  value,
  onChange,
}: {
  classes: SchoolClass[] | null;
  error: boolean;
  value: Assignment[];
  onChange: (next: Assignment[]) => void;
}) {
  const chosen = value.map((a) => a.className).filter(Boolean);
  const canAddAnother = !!classes && value.length < classes.length;
  const placeholder = error
    ? "Could not load classes"
    : classes === null
      ? "Loading classes..."
      : classes.length === 0
        ? "No classes yet"
        : "Select class";

  const update = (index: number, next: Assignment) => onChange(value.map((item, i) => (i === index ? next : item)));

  return (
    <div className="space-y-4">
      {error && (
        <p role="alert" className="text-sm text-red-500">
          Could not load classes. Close this window and open it again to retry.
        </p>
      )}
      {value.length === 0 && !error && (
        <p className="text-sm text-slate-500">No classes assigned yet. Add one now or later.</p>
      )}

      {value.map((assignment, index) => {
        const available = classes?.find((c) => c.name === assignment.className)?.subjects ?? [];
        const subjectLabel = !assignment.className
          ? "Select a class first"
          : available.length === 0
            ? "No subjects in this class"
            : assignment.subjects.join(", ") || "Select subject(s)";

        return (
          <div key={index} className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-700">Class {index + 1}</p>
              <button
                type="button"
                aria-label={`Remove class ${index + 1}`}
                onClick={() => onChange(value.filter((_, i) => i !== index))}
                className="cursor-pointer rounded-md p-1 text-slate-400 hover:text-red-600"
              >
                <Trash2 size={16} aria-hidden />
              </button>
            </div>

            <Field label="Class" required>
              <ClassSelect
                value={assignment.className}
                onChange={(name) => update(index, { className: name, subjects: [] })}
                classes={(classes ?? []).map((c) => c.name).filter((name) => name === assignment.className || !chosen.includes(name))}
                placeholder={placeholder}
              />
            </Field>

            <Field label="Subject(s)" required>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button type="button" variant="outline" disabled={!available.length} className="w-full justify-start">
                    <span className="truncate">{subjectLabel}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="max-h-60">
                  {available.map((name) => (
                    <DropdownMenuCheckboxItem
                      key={name}
                      checked={assignment.subjects.includes(name)}
                      onSelect={(e) => e.preventDefault()}
                      onCheckedChange={(checked) =>
                        update(index, {
                          ...assignment,
                          subjects: checked ? [...assignment.subjects, name] : assignment.subjects.filter((s) => s !== name),
                        })
                      }
                    >
                      {name}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </Field>
          </div>
        );
      })}

      <button
        type="button"
        disabled={!canAddAnother}
        onClick={() => onChange([...value, { className: "", subjects: [] }])}
        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 py-2.5 text-sm font-medium text-[var(--brand,#4338ca)] hover:bg-[var(--brand-soft,#eef2ff)] disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Plus size={16} aria-hidden />
        Add {value.length === 0 ? "a" : "another"} class
      </button>
    </div>
  );
}
