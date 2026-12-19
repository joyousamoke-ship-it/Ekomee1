"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { toast } from "sonner";
import { DOBPicker } from "../dob";
import { GenderSelect } from "../gender";
import { Field, FormSection, SubmitBar, inputClass } from "../field";
import { AssignmentsEditor, useSchoolClasses, type Assignment } from "./assignments-editor";
import { createTeacher } from "@/app/actions/teachers/create-teacher";
import { passwordProblem } from "@/app/lib/passwords";

const EMPTY = { fullName: "", email: "", password: "", phone: "", address: "", qualification: "" };
const plainInput = inputClass.replace("mt-1.5 ", "");

export default function AddTeachers({
  schoolId,
  onPendingChange,
}: {
  schoolId: string;
  onPendingChange?: (pending: boolean) => void;
}) {
  const [values, setValues] = useState(EMPTY);
  const [gender, setGender] = useState("");
  const [employmentDate, setEmploymentDate] = useState<Date | undefined>();
  const [dob, setDob] = useState<Date | undefined>();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(false);
  const { classes, error: classError } = useSchoolClasses(schoolId);
  const router = useRouter();

  const update = (key: keyof typeof EMPTY, value: string) => setValues((prev) => ({ ...prev, [key]: value }));

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    if (!gender) return void toast.error("Please choose a gender.");
    if (!employmentDate) return void toast.error("Please choose the employment date.");
    const problem = passwordProblem(values.password);
    if (problem) return void toast.error(problem);
    if (assignments.some((a) => !a.className || a.subjects.length === 0)) {
      return void toast.error("Each class needs at least one subject.");
    }

    setLoading(true);
    onPendingChange?.(true);
    try {
      const result = await createTeacher({
        ...values,
        gender,
        employmentDate: format(employmentDate, "yyyy-MM-dd"),
        dob: dob ? format(dob, "yyyy-MM-dd") : undefined,
        assignments,
      });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Teacher added. They will choose a new password at first login.");
      setValues(EMPTY);
      setGender("");
      setEmploymentDate(undefined);
      setDob(undefined);
      setAssignments([]);
      router.refresh();
    } catch {
      toast.error("Could not reach the server. Please try again.");
    } finally {
      setLoading(false);
      onPendingChange?.(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} aria-busy={loading} className="max-h-[70vh] overflow-y-auto p-1">
      <fieldset disabled={loading} className="min-w-0 space-y-6">
        <FormSection title="Teacher details">
          <Field label="Full name" required>
            <input required value={values.fullName} onChange={(e) => update("fullName", e.target.value)} className={plainInput} />
          </Field>
          <Field label="Email" required>
            <input type="email" required value={values.email} onChange={(e) => update("email", e.target.value)} className={plainInput} />
          </Field>
          <Field label="Phone number" required>
            <input type="tel" required value={values.phone} onChange={(e) => update("phone", e.target.value)} className={plainInput} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Gender" required>
              <GenderSelect value={gender} onChange={setGender} />
            </Field>
            <Field label="Employment date" required>
              <DOBPicker value={employmentDate} onChange={setEmploymentDate} placeholder="Pick employment date" />
            </Field>
          </div>
          <Field label="Temporary password" required>
            <input type="password" required minLength={8} value={values.password} onChange={(e) => update("password", e.target.value)} className={plainInput} />
          </Field>
          <p className="-mt-2 text-xs text-slate-500">8+ characters with upper and lower case, a number and a symbol. The teacher must replace it at first login.</p>
        </FormSection>

        <FormSection title="Optional details">
          <Field label="Date of birth">
            <DOBPicker value={dob} onChange={setDob} />
          </Field>
          <Field label="Residential address">
            <input value={values.address} onChange={(e) => update("address", e.target.value)} className={plainInput} />
          </Field>
          <Field label="Qualification">
            <input value={values.qualification} onChange={(e) => update("qualification", e.target.value)} className={plainInput} />
          </Field>
        </FormSection>

        <FormSection title="Classes taught">
          <AssignmentsEditor classes={classes} error={classError} value={assignments} onChange={setAssignments} />
        </FormSection>

        <SubmitBar>
          <button type="submit" className="flex w-full items-center justify-center gap-2 rounded-xl py-3 font-medium text-white transition disabled:cursor-not-allowed disabled:opacity-50">
            {loading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />}
            {loading ? "Adding Teacher..." : "Add Teacher"}
          </button>
        </SubmitBar>
      </fieldset>
    </form>
  );
}
