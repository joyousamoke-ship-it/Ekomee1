"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DOBPicker } from "../dob";
import { GenderSelect } from "../gender";
import { Field, FormSection, SubmitBar, inputClass } from "../field";
import { AssignmentsEditor, useSchoolClasses, type Assignment } from "./assignments-editor";
import { ResetPasswordButton } from "../reset-password-dialog";
import { saveTeacherAssignments, setTeacherStatus, updateTeacher } from "@/app/actions/teachers/manage-teachers";

type Teacher = {
  id: string;
  schoolId: string;
  fullName: string;
  phone: string;
  gender: string;
  employmentDate: string;
  dob: string;
  address: string;
  qualification: string;
  status: string;
};

type Open = "edit" | "classes" | "status" | null;

const plainInput = inputClass.replace("mt-1.5 ", "");
const outlineButton =
  "cursor-pointer rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50";
const toDate = (value: string) => (value ? new Date(`${value}T12:00:00`) : undefined);

export function TeacherActions({ teacher, assignments }: { teacher: Teacher; assignments: Assignment[] }) {
  const [open, setOpen] = useState<Open>(null);
  const [pending, setPending] = useState(false);
  const router = useRouter();
  const { classes, error: classError } = useSchoolClasses(teacher.schoolId);

  const [values, setValues] = useState({
    fullName: teacher.fullName,
    phone: teacher.phone,
    address: teacher.address,
    qualification: teacher.qualification,
  });
  const [gender, setGender] = useState(teacher.gender);
  const [employmentDate, setEmploymentDate] = useState<Date | undefined>(toDate(teacher.employmentDate));
  const [dob, setDob] = useState<Date | undefined>(toDate(teacher.dob));
  const [draft, setDraft] = useState<Assignment[]>(assignments);

  const active = teacher.status === "active";
  // A dialog cannot be closed while it is saving
  const toggle = (name: Exclude<Open, null>) => (next: boolean) => {
    if (!pending) setOpen(next ? name : null);
  };

  async function run(action: () => Promise<{ success: boolean; error?: string }>, done: string) {
    if (pending) return;
    setPending(true);
    try {
      const result = await action();
      if (!result.success) {
        toast.error(result.error ?? "Something went wrong.");
        return;
      }
      toast.success(done);
      setOpen(null);
      router.refresh();
    } catch {
      toast.error("Could not reach the server. Please try again.");
    } finally {
      setPending(false);
    }
  }

  function handleEdit(e: FormEvent) {
    e.preventDefault();
    if (!gender) return void toast.error("Please choose a gender.");
    if (!employmentDate) return void toast.error("Please choose the employment date.");
    run(
      () =>
        updateTeacher({
          id: teacher.id,
          ...values,
          gender,
          employmentDate: format(employmentDate, "yyyy-MM-dd"),
          dob: dob ? format(dob, "yyyy-MM-dd") : "",
        }),
      "Teacher updated"
    );
  }

  function handleAssignments() {
    if (draft.some((a) => !a.className || a.subjects.length === 0)) {
      return void toast.error("Each class needs at least one subject.");
    }
    run(() => saveTeacherAssignments({ id: teacher.id, assignments: draft }), "Assignments saved");
  }

  const update = (key: keyof typeof values, value: string) => setValues((prev) => ({ ...prev, [key]: value }));

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setOpen("edit")} className="cursor-pointer rounded-xl bg-[var(--brand,#4338ca)] px-4 py-2.5 text-sm font-medium text-white shadow-[0_8px_20px_var(--brand-shadow,rgba(67,56,202,0.28))] hover:bg-[var(--brand-dark,#3730a3)]">
          Edit details
        </button>
        <button type="button" onClick={() => setOpen("classes")} className={outlineButton}>Manage classes</button>
        <ResetPasswordButton kind="teacher" id={teacher.id} name={teacher.fullName || "this teacher"} />
        <button type="button" onClick={() => setOpen("status")} className={`cursor-pointer rounded-xl border px-4 py-2.5 text-sm font-medium ${active ? "border-red-200 text-red-600 hover:bg-red-50" : "border-slate-300 text-slate-700 hover:bg-slate-50"}`}>
          {active ? "Deactivate" : "Reactivate"}
        </button>
      </div>

      <Dialog open={open === "edit"} onOpenChange={toggle("edit")}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Edit teacher details</DialogTitle>
            <DialogDescription>The login email cannot be changed here.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEdit} aria-busy={pending} className="max-h-[70vh] overflow-y-auto p-1">
            <fieldset disabled={pending} className="min-w-0 space-y-6">
              <FormSection title="Teacher details">
                <Field label="Full name" required>
                  <input required value={values.fullName} onChange={(e) => update("fullName", e.target.value)} className={plainInput} />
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
              <SubmitBar>
                <button type="submit" className="flex w-full items-center justify-center gap-2 rounded-xl py-3 font-medium text-white disabled:opacity-50">
                  {pending && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />}
                  {pending ? "Saving..." : "Save changes"}
                </button>
              </SubmitBar>
            </fieldset>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={open === "classes"} onOpenChange={toggle("classes")}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Classes and subjects</DialogTitle>
            <DialogDescription>Choose the classes this teacher teaches and the subjects in each.</DialogDescription>
          </DialogHeader>
          <div className="max-h-[60vh] space-y-5 overflow-y-auto p-1">
            <fieldset disabled={pending}>
              <AssignmentsEditor classes={classes} error={classError} value={draft} onChange={setDraft} />
            </fieldset>
          </div>
          <button type="button" disabled={pending || !classes} onClick={handleAssignments} className="w-full cursor-pointer rounded-xl bg-[var(--brand,#4338ca)] py-3 font-medium text-white hover:bg-[var(--brand-dark,#3730a3)] disabled:cursor-not-allowed disabled:opacity-50">
            {pending ? "Saving..." : "Save assignments"}
          </button>
        </DialogContent>
      </Dialog>

      <Dialog open={open === "status"} onOpenChange={toggle("status")}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>{active ? "Deactivate this teacher?" : "Reactivate this teacher?"}</DialogTitle>
            <DialogDescription>
              {active
                ? "They will no longer be able to log in. Their records and assignments are kept, and you can reactivate them at any time."
                : "They will be able to log in again."}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" disabled={pending} onClick={() => setOpen(null)} className={outlineButton}>Cancel</button>
            <button
              type="button"
              disabled={pending}
              onClick={() => run(() => setTeacherStatus({ id: teacher.id, status: active ? "inactive" : "active" }), active ? "Teacher deactivated" : "Teacher reactivated")}
              className={`cursor-pointer rounded-xl px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50 ${active ? "bg-red-600 hover:bg-red-700" : "bg-[var(--brand,#4338ca)] hover:bg-[var(--brand-dark,#3730a3)]"}`}
            >
              {pending ? "Saving..." : active ? "Deactivate" : "Reactivate"}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
