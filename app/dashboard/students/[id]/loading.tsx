export default function Loading() {
  return (
    <div role="status" aria-label="Loading student" className="mx-auto max-w-4xl animate-pulse space-y-6">
      <div className="h-5 w-28 rounded bg-slate-200" />
      <div className="h-28 rounded-3xl bg-slate-200" />
      <div className="grid gap-6 md:grid-cols-2">
        <div className="h-56 rounded-3xl bg-slate-200" />
        <div className="h-56 rounded-3xl bg-slate-200" />
        <div className="h-32 rounded-3xl bg-slate-200 md:col-span-2" />
      </div>
    </div>
  );
}
