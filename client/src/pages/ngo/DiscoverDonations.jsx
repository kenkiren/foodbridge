import { useEffect, useState } from 'react'
import { ArrowLeft, LoaderCircle, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import DonationCard from '../../components/donations/DonationCard'
import { getDiscoverableDonations } from '../../services/auth.service'

export default function DiscoverDonations() {
  const [result, setResult] = useState({ items: [], pagination: { page: 1, pages: 1, total: 0 } })
  const [filters, setFilters] = useState({ search: '', foodType: '', city: '', minAvailable: '', sort: 'newest' })
  const [query, setQuery] = useState({})
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getDiscoverableDonations({ page: 1, limit: 12, ...query })
      .then((response) => {
        if (active) setResult(response)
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
  }, [query])

  function search(event) {
    event.preventDefault()
    setIsLoading(true)
    setError('')
    setQuery(Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== '')))
  }

  return (
    <main className="min-h-screen bg-[#f7f6f1] px-4 py-6 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <Link to="/ngo/dashboard" className="inline-flex items-center gap-2 text-sm font-medium text-emerald-800">
          <ArrowLeft size={16} /> Back to dashboard
        </Link>
        <header className="mt-5">
          <p className="text-sm font-medium text-emerald-800">Available now</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Discover surplus food</h1>
        </header>
        <form onSubmit={search} className="mt-6 grid gap-3 rounded-2xl border border-stone-200 bg-white p-4 lg:grid-cols-[1fr_160px_180px_170px_150px_auto]">
          <label className="relative">
            <Search size={16} className="absolute left-3 top-3 text-stone-400" />
            <input aria-label="Search donations" value={filters.search} onChange={(event) => setFilters({ ...filters, search: event.target.value })} placeholder="Search title or description" className="w-full rounded-xl border border-stone-300 py-2.5 pl-9 pr-3 text-sm" />
          </label>
          <select aria-label="Food type" value={filters.foodType} onChange={(event) => setFilters({ ...filters, foodType: event.target.value })} className="rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm">
            <option value="">All foods</option><option value="VEG">Vegetarian</option><option value="NON_VEG">Non-vegetarian</option><option value="MIXED">Mixed</option>
          </select>
          <input aria-label="City" value={filters.city} onChange={(event) => setFilters({ ...filters, city: event.target.value })} placeholder="City" className="rounded-xl border border-stone-300 px-3 py-2.5 text-sm" />
          <input aria-label="Minimum portions" type="number" min="1" value={filters.minAvailable} onChange={(event) => setFilters({ ...filters, minAvailable: event.target.value })} placeholder="Minimum portions" className="rounded-xl border border-stone-300 px-3 py-2.5 text-sm" />
          <select aria-label="Sort donations" value={filters.sort} onChange={(event) => setFilters({ ...filters, sort: event.target.value })} className="rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm">
            <option value="newest">Newest</option><option value="pickupDeadline">Earliest pickup</option>
          </select>
          <button className="rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white">Search</button>
        </form>
        {error && <p className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-800" role="alert">{error}</p>}
        {isLoading ? (
          <p className="mt-8 flex items-center gap-2 text-stone-600" role="status"><LoaderCircle size={18} className="animate-spin" /> Loading donations…</p>
        ) : result.items.length ? (
          <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {result.items.map((donation) => (
              <DonationCard key={donation.id} donation={donation} detailsPath={`/ngo/donations/${donation.id}`} />
            ))}
          </div>
        ) : (
          <div className="mt-6 rounded-3xl border border-dashed border-stone-300 bg-white p-10 text-center">
            <p className="font-semibold">No available donations</p>
            <p className="mt-2 text-sm text-stone-600">Try a broader search or check again later.</p>
          </div>
        )}
      </div>
    </main>
  )
}
