import { Clock3, MapPin, PackageOpen } from 'lucide-react'
import { Link } from 'react-router-dom'
import DeadlineIndicator from './DeadlineIndicator'
import DonationStatusBadge from './DonationStatusBadge'

export default function DonationCard({ donation, detailsPath, mine = false }) {
  return (
    <article className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm">
      {donation.imageUrl ? (
        <img src={donation.imageUrl} alt="" className="h-44 w-full object-cover" />
      ) : (
        <div className="grid h-44 place-items-center bg-emerald-50 text-emerald-800" aria-label="No donation image">
          <PackageOpen size={44} aria-hidden="true" />
        </div>
      )}
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-semibold tracking-tight">{donation.title}</h2>
          {mine && <DonationStatusBadge status={donation.status} />}
        </div>
        <p className="mt-2 text-sm text-stone-600">
          {donation.donorOrganisation?.name || 'FoodBridge donor'}
        </p>
        <div className="mt-4 grid gap-2 text-sm text-stone-600">
          <p className="flex items-center gap-2">
            <PackageOpen size={16} className="text-emerald-800" aria-hidden="true" />
            {donation.availableQuantity} of {donation.totalQuantity} portions · {donation.foodType}
          </p>
          {donation.donorOrganisation?.city && (
            <p className="flex items-center gap-2">
              <MapPin size={16} className="text-emerald-800" aria-hidden="true" />
              {donation.donorOrganisation.city}
            </p>
          )}
          <p className="flex items-center gap-2">
            <Clock3 size={16} className="text-emerald-800" aria-hidden="true" />
            <DeadlineIndicator pickupDeadline={donation.pickupDeadline} />
          </p>
        </div>
        <Link
          to={detailsPath}
          className="mt-5 inline-flex w-full justify-center rounded-xl border border-emerald-800 px-4 py-2.5 text-sm font-semibold text-emerald-900 hover:bg-emerald-50"
        >
          View details
        </Link>
      </div>
    </article>
  )
}
