export function DashboardHeroSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="h-3.5 w-24 rounded-md skeleton-shimmer" />
        <div className="h-12 w-56 rounded-lg skeleton-shimmer" />
        <div className="h-4 w-40 rounded-md skeleton-shimmer" />
      </div>
      <div className="h-[240px] w-full rounded-[12px] skeleton-shimmer" />
    </div>
  );
}

export function TableSkeletonRows({ rows = 6, cols = 6 }: { rows?: number; cols?: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, rIdx) => (
        <tr key={rIdx} className="h-[54px] border-b border-[var(--border-hairline)]">
          {Array.from({ length: cols }).map((__, cIdx) => (
            <td key={cIdx} className="px-4 py-3">
              <div
                className={`h-3.5 rounded-md skeleton-shimmer ${
                  cIdx === 0 ? 'w-24' : cIdx === cols - 1 ? 'w-14 ml-auto' : 'w-16 ml-auto'
                }`}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}
