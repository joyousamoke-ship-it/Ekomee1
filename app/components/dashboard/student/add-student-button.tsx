"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import AddStudents from "./addstudent";

// Reuses the existing registration form
export function AddStudentButton({ schoolId }: { schoolId: string }) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
      <DialogTrigger asChild>
        <button type="button" className="flex items-center justify-center gap-2 rounded-2xl bg-[var(--brand,#4338ca)] px-5 py-3 font-medium text-white shadow-[0_8px_20px_var(--brand-shadow,rgba(67,56,202,0.28))] transition hover:bg-[var(--brand-dark,#3730a3)]">
          <Plus size={18} aria-hidden />
          Add Student
        </button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Add New Student</DialogTitle>
        </DialogHeader>
        <AddStudents schoolId={schoolId} onPendingChange={setPending} />
      </DialogContent>
    </Dialog>
  );
}
