"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import AddTeachers from "./addteacher";

export function AddTeacherButton({ schoolId }: { schoolId: string }) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
      <DialogTrigger asChild>
        <button type="button" className="flex items-center justify-center gap-2 rounded-2xl bg-[var(--brand,#4338ca)] px-5 py-3 font-medium text-white shadow-[0_8px_20px_var(--brand-shadow,rgba(67,56,202,0.28))] transition hover:bg-[var(--brand-dark,#3730a3)]">
          <Plus size={18} aria-hidden />
          Add Teacher
        </button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Add New Teacher</DialogTitle>
        </DialogHeader>
        <AddTeachers schoolId={schoolId} onPendingChange={setPending} />
      </DialogContent>
    </Dialog>
  );
}
