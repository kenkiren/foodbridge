import { useEffect, useState } from 'react'
import { ArrowLeft, LoaderCircle, Plus, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import DonationCard from '../../components/donations/DonationCard'
import { getMyDonations } from '../../services/auth.service'

export default function MyDonations() {
  const [donations, setDonations] = useState([])
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getMyDonations()
      .then((items) => {
        if (active) setDonations(items)
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Unable to load donations.')
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const filtered = donations.filter((donation) => {
    const matchesSearch = donation.title.toLowerCase().includes(search.toLowerCase())
    return matchesSearch && (!status || donation.status === status)
  })

  return (
    <main className="min-h-screen bg-[#f7f6f1] px-4 py-6 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <Link to="/donor/dashboard" className="inline-flex items-center gap-2 text-sm font-medium text-emerald-800">
          <ArrowLeft size={16} /> Back to dashboard
        </Link>
        <header className="mt-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-emerald-800">Donor tools</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight">My donations</h1>
          </div>
          <Link to="/donor/donations/new" className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 text-sm font-semibold text-white">
            <Plus size={17} /> Publish donation
          </Link>
        </header>
        <div className="mt-6 grid gap-3 rounded-2xl border border-stone-200 bg-white p-4 sm:grid-cols-[1fr_220px]">
          <label className="relative">
            <Search size={16} className="absolute left-3 top-3 text-stone-400" />
            <input aria-label="Search donations" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search your donations" className="w-full rounded-xl border border-stone-300 py-2.5 pl-9 pr-3 text-sm" />
          </label>
          <select aria-label="Filter donation status" value={status} onChange={(event) => setStatus(event.target.value)} className="rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm">
            <option value="">All statuses</option>
            <option value="OPEN">Open</option>
            <option value="PARTIALLY_CLAIMED">Partially claimed</option>
            <option value="FULLY_CLAIMED">Fully claimed</option>
            <option value="COMPLETED">Completed</option>
            <option value="EXPIRED">Expired</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
        {error && <p className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-800" role="alert">{error}</p>}
        {isLoading ? (
          <p className="mt-8 flex items-center gap-2 text-stone-600" role="status"><LoaderCircle size={18} className="animate-spin" /> Loading donations…</p>
        ) : filtered.length ? (
          <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((donation) => (
              <DonationCard key={donation.id} donation={donation} detailsPath={`/donor/donations/${donation.id}`} mine />
            ))}
          </div>
        ) : (
          <div className="mt-6 rounded-3xl border border-dashed border-stone-300 bg-white p-10 text-center text-sm text-stone-600">
            No donations match this view.
          </div>
        )}
      </div>
    </main>
  )
}
