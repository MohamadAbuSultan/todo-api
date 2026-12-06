/**
 * TodoSkeleton: the loading placeholder shown while the initial list loads.
 */

export function TodoSkeleton() {
  return (
    <div className="flex flex-col gap-2" aria-hidden="true">
      <span className="sr-only">جارٍ التحميل…</span>
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="flex items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-900/60 px-3 py-3"
        >
          <div className="h-5 w-5 animate-pulse rounded-md bg-zinc-800 motion-reduce:animate-none" />
          <div className="h-4 flex-1 animate-pulse rounded bg-zinc-800 motion-reduce:animate-none" />
          <div className="h-4 w-8 animate-pulse rounded bg-zinc-800 motion-reduce:animate-none" />
        </div>
      ))}
    </div>
  );
}
