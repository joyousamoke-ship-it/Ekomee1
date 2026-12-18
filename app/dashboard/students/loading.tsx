export default function Loading() {
  return (
    <div role="status" aria-label="Loading students" className="animate-pulse space-y-6">
      <div className="h-9 w-40 rounded-xl bg-slate-200" />
      <div className="grid grid-cols-2 gap-3 sm:gap-6 xl:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-28 rounded-3xl bg-slate-200" />
        ))}
      </div>
      <div className="space-y-3 rounded-3xl bg-white p-6">
        <div className="h-11 rounded-xl bg-slate-200" />
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-14 rounded-xl bg-slate-100" />
        ))}
      </div>
    </div>
  );
}
