import { useEffect, useState } from 'react'
import { LoaderCircle, Search } from 'lucide-react'
import AdminLayout from '../../components/AdminLayout'
import ConfirmDialog from '../../components/ConfirmDialog'
import DonationStatusBadge from '../../components/donations/DonationStatusBadge'
import ResponsiveTable from '../../components/ResponsiveTable'
import { getAdminDonations } from '../../services/auth.service'

export default function AdminDonations() {
  const [result, setResult] = useState({ items: [], pagination: { page: 1, pages: 1, total: 0 } })
  const [filters, setFilters] = useState({ search: '', status: '' })
  const [query, setQuery] = useState({})
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    let active = true
    getAdminDonations({ page: 1, limit: 20, ...query })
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

  const columns = [
    { key: 'title', label: 'Donation' },
    { key: 'donor', label: 'Donor', render: (item) => item.donorOrganisation?.name || '—' },
    { key: 'quantities', label: 'Quantities', render: (item) => `${item.availableQuantity} / ${item.totalQuantity}` },
    { key: 'foodType', label: 'Food type' },
    { key: 'status', label: 'Status', render: (item) => <DonationStatusBadge status={item.status} /> },
    { key: 'deadline', label: 'Pickup deadline', render: (item) => new Date(item.pickupDeadline).toLocaleString() },
    { key: 'actions', label: 'Actions', render: (item) => <button type="button" onClick={() => setSelected(item)} className="font-semibold text-emerald-800 hover:underline">View</button> },
  ]

  return (
    <AdminLayout>
      <header>
        <p className="text-sm font-medium text-emerald-800">Platform monitoring</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">Donations</h1>
      </header>
      <form onSubmit={search} className="mt-6 grid gap-3 rounded-2xl border border-stone-200 bg-white p-4 sm:grid-cols-[1fr_220px_auto]">
        <label className="relative">
          <Search size={16} className="absolute left-3 top-3 text-stone-400" />
          <input aria-label="Search donations" value={filters.search} onChange={(event) => setFilters({ ...filters, search: event.target.value })} placeholder="Search title or donor" className="w-full rounded-xl border border-stone-300 py-2.5 pl-9 pr-3 text-sm" />
        </label>
        <select aria-label="Donation status" value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })} className="rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm">
          <option value="">All statuses</option>
          <option value="OPEN">Open</option><option value="PARTIALLY_CLAIMED">Partially claimed</option><option value="FULLY_CLAIMED">Fully claimed</option>
          <option value="COMPLETED">Completed</option><option value="EXPIRED">Expired</option><option value="CANCELLED">Cancelled</option>
        </select>
        <button className="rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white">Search</button>
      </form>
      {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</p>}
      <div className="mt-5">
        {isLoading ? (
          <p className="flex items-center gap-2 py-10 text-stone-600" role="status"><LoaderCircle size={18} className="animate-spin" /> Loading donations…</p>
        ) : (
          <ResponsiveTable columns={columns} rows={result.items} emptyMessage="No donations match these filters." />
        )}
      </div>
      {selected && (
        <ConfirmDialog title={selected.title} description="Read-only donation details" confirmLabel="Close" onConfirm={() => setSelected(null)} onCancel={() => setSelected(null)}>
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div><dt className="text-stone-500">Donor</dt><dd>{selected.donorOrganisation?.name}</dd></div>
            <div><dt className="text-stone-500">Status</dt><dd><DonationStatusBadge status={selected.status} /></dd></div>
            <div><dt className="text-stone-500">Quantities</dt><dd>{selected.availableQuantity} available / {selected.totalQuantity} total</dd></div>
            <div><dt className="text-stone-500">Food type</dt><dd>{selected.foodType}</dd></div>
            <div className="sm:col-span-2"><dt className="text-stone-500">Pickup address</dt><dd>{selected.pickupAddress}</dd></div>
          </dl>
        </ConfirmDialog>
      )}
    </AdminLayout>
  )
}
