const styles = {
  PENDING: 'bg-amber-50 text-amber-800 ring-amber-700/15',
  VERIFIED: 'bg-emerald-50 text-emerald-800 ring-emerald-700/15',
  REJECTED: 'bg-red-50 text-red-800 ring-red-700/15',
  ACTIVE: 'bg-emerald-50 text-emerald-800 ring-emerald-700/15',
  INACTIVE: 'bg-stone-100 text-stone-700 ring-stone-500/15',
}

export default function StatusBadge({ status }) {
  const label = status === 'ACTIVE' ? 'Active' : status === 'INACTIVE' ? 'Inactive' : status
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${styles[status] || styles.PENDING}`}
    >
      {label.charAt(0) + label.slice(1).toLowerCase()}
    </span>
  )
}
