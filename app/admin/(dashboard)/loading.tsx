export default function AdminLoading() {
  return (
    <div role="status" aria-live="polite" aria-label="Loading admin data">
      <div className="skeleton h-7 w-40" />
      <div className="mt-2 skeleton h-4 w-72" />
      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="skeleton h-28 w-full" />
        ))}
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}
