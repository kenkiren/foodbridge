import { useEffect, useState } from 'react'
import { ArrowLeft, LoaderCircle, MapPin, PackageOpen } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import DeadlineIndicator from '../../components/donations/DeadlineIndicator'
import QuantityProgress from '../../components/donations/QuantityProgress'
import { getDonation } from '../../services/auth.service'

export default function NgoDonationDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [donation, setDonation] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getDonation(id)
      .then((result) => {
        if (active) setDonation(result)
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Donation is unavailable.')
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [id])

  return (
    <main className="min-h-screen bg-[#f7f6f1] px-4 py-6 sm:px-8">
      <div className="mx-auto max-w-4xl">
        <button type="button" onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-sm font-medium text-emerald-800">
          <ArrowLeft size={16} /> Back to discoveries
        </button>
        {error && <p className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-800" role="alert">{error}</p>}
        {isLoading ? (
          <p className="mt-8 flex items-center gap-2 text-stone-600" role="status"><LoaderCircle size={18} className="animate-spin" /> Loading donation…</p>
        ) : donation && (
          <article className="mt-6 overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm">
            {donation.imageUrl ? <img src={donation.imageUrl} alt="" className="h-72 w-full object-cover" /> : <div className="grid h-72 place-items-center bg-emerald-50 text-emerald-800"><PackageOpen size={48} /></div>}
            <div className="p-6 sm:p-8">
              <p className="text-sm font-medium text-emerald-800">{donation.donorOrganisation?.name}</p>
              <h1 className="mt-1 text-3xl font-semibold tracking-tight">{donation.title}</h1>
              <p className="mt-4 leading-7 text-stone-600">{donation.description || 'No description provided.'}</p>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <p className="flex items-center gap-2 text-sm"><PackageOpen size={17} className="text-emerald-800" /> {donation.foodType} · {donation.availableQuantity} portions available</p>
                <p className="flex items-center gap-2 text-sm"><MapPin size={17} className="text-emerald-800" /> {donation.pickupAddress}</p>
              </div>
              <div className="mt-5"><DeadlineIndicator pickupDeadline={donation.pickupDeadline} /></div>
              <div className="mt-6"><QuantityProgress totalQuantity={donation.totalQuantity} availableQuantity={donation.availableQuantity} /></div>
              <p className="mt-6 rounded-xl bg-stone-100 p-4 text-sm leading-6 text-stone-600">Prototype disclaimer: donor-provided food details are not independently verified food safety information.</p>
            </div>
          </article>
        )}
      </div>
    </main>
  )
}
