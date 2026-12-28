interface StatusBadgeProps {
  status: string
}

const statusStyles: Record<string, string> = {
  ACTIVE: 'bg-teal-100 text-teal-800',
  CONFIRMED: 'bg-sky-100 text-sky-800',
  IN_PROGRESS: 'bg-amber-100 text-amber-800',
  COMPLETED: 'bg-teal-100 text-teal-800',
  CANCELLED: 'bg-red-100 text-red-800',
  NO_SHOW: 'bg-slate-200 text-slate-700',
  PENDING: 'bg-amber-100 text-amber-800',
  SUSPENDED: 'bg-red-100 text-red-800',
  INACTIVE: 'bg-slate-200 text-slate-700',
  MAINTENANCE: 'bg-amber-100 text-amber-800',
}

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[status] ?? 'bg-slate-100 text-slate-700'}`}
    >
      {status.replaceAll('_', ' ')}
    </span>
  )
}
