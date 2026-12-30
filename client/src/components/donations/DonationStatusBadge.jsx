import { humanDonationStatus } from '../../utils/donationStatusLabel'

const styles = {
  OPEN: 'bg-emerald-50 text-emerald-800 ring-emerald-700/15',
  PARTIALLY_CLAIMED: 'bg-blue-50 text-blue-800 ring-blue-700/15',
  FULLY_CLAIMED: 'bg-violet-50 text-violet-800 ring-violet-700/15',
  COMPLETED: 'bg-teal-50 text-teal-800 ring-teal-700/15',
  EXPIRED: 'bg-stone-100 text-stone-700 ring-stone-500/15',
  CANCELLED: 'bg-red-50 text-red-800 ring-red-700/15',
}

export default function DonationStatusBadge({ status }) {
  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${styles[status] || styles.EXPIRED}`}>
      {humanDonationStatus(status)}
    </span>
  )
}
