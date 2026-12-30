import { useEffect, useState } from 'react'
import { ArrowLeft, Edit3, LoaderCircle, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ConfirmDialog from '../../components/ConfirmDialog'
import DeadlineIndicator from '../../components/donations/DeadlineIndicator'
import DonationStatusBadge from '../../components/donations/DonationStatusBadge'
import QuantityProgress from '../../components/donations/QuantityProgress'
import { cancelDonation, getDonation } from '../../services/auth.service'

export default function DonationDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [donation, setDonation] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [showCancel, setShowCancel] = useState(false)
  const [busy, setBusy] = useState(false)
  const [now] = useState(() => Date.now())

  useEffect(() => {
    let active = true
    getDonation(id)
      .then((result) => {
        if (active) setDonation(result)
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Unable to load donation.')
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [id])

  async function confirmCancel() {
    setBusy(true)
    setError('')
    try {
      const result = await cancelDonation(id)
      setDonation(result)
      setShowCancel(false)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to cancel donation.')
    } finally {
      setBusy(false)
    }
  }

  const canChange = donation && !donation.cancelledAt &&
    new Date(donation.pickupDeadline).getTime() > now

  return (
    <main className="min-h-screen bg-[#f7f6f1] px-4 py-6 sm:px-8">
      <div className="mx-auto max-w-4xl">
        <button type="button" onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-sm font-medium text-emerald-800">
          <ArrowLeft size={16} /> Back
        </button>
        {error && <p className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-800" role="alert">{error}</p>}
        {isLoading ? (
          <p className="mt-8 flex items-center gap-2 text-stone-600" role="status"><LoaderCircle size={18} className="animate-spin" /> Loading donation…</p>
        ) : donation && (
          <article className="mt-6 overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm">
            {donation.imageUrl ? (
              <img src={donation.imageUrl} alt="" className="h-72 w-full object-cover" />
            ) : (
              <div className="h-72 bg-emerald-50" aria-label="No donation image" />
            )}
            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-emerald-800">{donation.donorOrganisation?.name}</p>
                  <h1 className="mt-1 text-3xl font-semibold tracking-tight">{donation.title}</h1>
                </div>
                <DonationStatusBadge status={donation.status} />
              </div>
              <p className="mt-5 leading-7 text-stone-600">{donation.description || 'No description provided.'}</p>
              <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
                <div><dt className="text-stone-500">Food type</dt><dd className="mt-1 font-medium">{donation.foodType}</dd></div>
                <div><dt className="text-stone-500">Pickup address</dt><dd className="mt-1 font-medium">{donation.pickupAddress}</dd></div>
                <div><dt className="text-stone-500">Prepared</dt><dd className="mt-1 font-medium">{new Date(donation.preparedAt).toLocaleString()}</dd></div>
                <div><dt className="text-stone-500">Pickup deadline</dt><dd className="mt-1"><DeadlineIndicator pickupDeadline={donation.pickupDeadline} /></dd></div>
              </dl>
              <div className="mt-6">
                <QuantityProgress totalQuantity={donation.totalQuantity} availableQuantity={donation.availableQuantity} />
              </div>
              {donation.overdueUncollectedQuantity > 0 && (
                <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                  {donation.overdueUncollectedQuantity} reserved portion(s) remain uncollected after the pickup deadline.
                </p>
              )}
              {canChange && (
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link to={`/donor/donations/${id}/edit`} className="inline-flex items-center gap-2 rounded-xl border border-emerald-800 px-5 py-3 text-sm font-semibold text-emerald-900">
                    <Edit3 size={16} /> Edit
                  </Link>
                  <button type="button" onClick={() => setShowCancel(true)} className="inline-flex items-center gap-2 rounded-xl bg-red-700 px-5 py-3 text-sm font-semibold text-white">
                    <Trash2 size={16} /> Cancel donation
                  </button>
                </div>
              )}
            </div>
          </article>
        )}
      </div>
      {showCancel && (
        <ConfirmDialog
          title="Cancel this donation?"
          description="The listing will remain in your history with cancelled status. It will leave NGO discovery."
          confirmLabel="Cancel donation"
          tone="danger"
          busy={busy}
          onConfirm={confirmCancel}
          onCancel={() => setShowCancel(false)}
        />
      )}
    </main>
  )
}
