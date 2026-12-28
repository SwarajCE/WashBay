interface LoadingSkeletonProps {
  lines?: number
}

export function LoadingSkeleton({ lines = 3 }: LoadingSkeletonProps) {
  return (
    <div role="status" aria-label="Loading" className="animate-pulse space-y-3">
      {Array.from({ length: lines }, (_, index) => (
        <div
          key={index}
          className={`h-4 rounded bg-slate-200 ${index === 0 ? 'w-2/3' : 'w-full'}`}
        />
      ))}
    </div>
  )
}
