export function Skeleton({ className = "h-4 w-full" }) {
  return (
    <div
      aria-hidden="true"
      className={`rounded-[6px] bg-[#E2E8F0] skeleton-shimmer ${className}`}
    />
  );
}

export function SkeletonCard({ lines = 3 }) {
  return (
    <div
      aria-busy="true"
      aria-hidden="true"
      className="rounded-[8px] border border-[#E2E8F0] bg-white p-5"
    >
      <Skeleton className="h-5 w-2/5" />
      <div className="mt-3 space-y-2.5">
        {Array.from({ length: lines }).map((_, idx) => (
          <Skeleton
            key={idx}
            className={`h-3.5 ${idx === lines - 1 ? "w-3/4" : "w-full"}`}
          />
        ))}
      </div>
    </div>
  );
}
