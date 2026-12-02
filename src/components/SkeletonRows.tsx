export function KpiSkeletonGrid() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          className="rounded-xl border border-white/[0.08] bg-[#111216] p-5 animate-pulse"
        >
          <div className="h-3.5 w-24 rounded bg-zinc-800 mb-3" />
          <div className="h-7 w-32 rounded bg-zinc-800/80 mb-2" />
          <div className="h-3 w-20 rounded bg-zinc-800/60" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeletonRows({ rows = 6, cols = 6 }: { rows?: number; cols?: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, rIdx) => (
        <tr key={rIdx} className="border-b border-white/[0.06] animate-pulse">
          {Array.from({ length: cols }).map((__, cIdx) => (
            <td key={cIdx} className="px-4 py-3.5">
              <div
                className={`h-4 rounded bg-zinc-800/70 ${
                  cIdx === 0 ? 'w-24' : cIdx === cols - 1 ? 'w-16 ml-auto' : 'w-16'
                }`}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}
