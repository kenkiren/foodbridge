import { useEffect, useState } from 'react'
import { LoaderCircle, Search } from 'lucide-react'
import AdminLayout from '../../components/AdminLayout'
import ConfirmDialog from '../../components/ConfirmDialog'
import ResponsiveTable from '../../components/ResponsiveTable'
import StatusBadge from '../../components/StatusBadge'
import {
  getAdminOrganisations,
  reviewAdminOrganisation,
} from '../../services/auth.service'

const emptyResult = { items: [], pagination: { page: 1, limit: 20, total: 0, pages: 0 } }

function formatDate(value) {
  return value ? new Date(value).toLocaleDateString() : '—'
}

export default function AdminOrganisations() {
  const [result, setResult] = useState(emptyResult)
  const [filters, setFilters] = useState({ search: '', role: '', verificationStatus: '' })
  const [query, setQuery] = useState({})
  const [refreshKey, setRefreshKey] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [selected, setSelected] = useState(null)
  const [decision, setDecision] = useState('')
  const [reason, setReason] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    let active = true
    getAdminOrganisations({ page: 1, limit: 20, ...query })
      .then((response) => {
        if (active) setResult(response)
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Unable to load organisations.')
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [query, refreshKey])

  function search(event) {
    event.preventDefault()
    setIsLoading(true)
    setError('')
    const next = Object.fromEntries(
      Object.entries(filters).filter(([, value]) => value),
    )
    setQuery(next)
  }

  function changePage(page) {
    const next = { ...query, page }
    setIsLoading(true)
    setError('')
    setQuery(next)
  }

  async function confirmReview() {
    if (!selected || !decision) return
    setIsSaving(true)
    setError('')
    setNotice('')
    setIsLoading(true)
    try {
      await reviewAdminOrganisation(
        selected.id,
        decision,
        reason.trim(),
        selected.updatedAt,
      )
      setDecision('')
      setSelected(null)
      setReason('')
      setNotice(`Organisation ${decision.toLowerCase()} successfully.`)
      setRefreshKey((current) => current + 1)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to save organisation review.')
      if (requestError.response?.status === 409) setRefreshKey((current) => current + 1)
    } finally {
      setIsSaving(false)
      setIsLoading(false)
    }
  }

  const columns = [
    {
      key: 'name',
      label: 'Organisation',
      render: (item) => (
        <div>
          <p className="font-semibold text-stone-900">{item.name}</p>
          <p className="mt-1 text-xs text-stone-500">{item.user?.email}</p>
        </div>
      ),
    },
    {
      key: 'role',
      label: 'Type',
      render: (item) => item.user?.role === 'NGO' ? 'NGO' : 'Donor',
    },
    { key: 'city', label: 'City' },
    { key: 'verificationStatus', label: 'Status', render: (item) => <StatusBadge status={item.verificationStatus} /> },
    { key: 'updatedAt', label: 'Last updated', render: (item) => formatDate(item.updatedAt) },
    {
      key: 'actions',
      label: 'Actions',
      render: (item) => (
        <div className="flex gap-3">
          <button type="button" className="font-medium text-emerald-800 hover:underline" onClick={() => { setSelected(item); setDecision('') }}>
            Details
          </button>
          {item.verificationStatus === 'PENDING' && (
            <button type="button" className="font-medium text-emerald-800 hover:underline" onClick={() => { setSelected(item); setDecision('VERIFIED'); setReason('') }}>
              Review
            </button>
          )}
        </div>
      ),
    },
  ]

  return (
    <AdminLayout>
      <header>
        <p className="text-sm font-medium text-emerald-800">Review queue</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">Organisations</h1>
        <p className="mt-2 text-sm text-stone-600">Review profile details and verification requests.</p>
      </header>
      <form onSubmit={search} className="mt-6 grid gap-3 rounded-2xl border border-stone-200 bg-white p-4 sm:grid-cols-[1fr_180px_210px_auto]">
        <label className="sr-only" htmlFor="org-search">Search organisations</label>
        <input id="org-search" value={filters.search} onChange={(event) => setFilters({ ...filters, search: event.target.value })} placeholder="Search name, contact or city" className="rounded-xl border border-stone-300 px-4 py-2.5 text-sm outline-none focus:border-emerald-700" />
        <label className="sr-only" htmlFor="org-role">Organisation type</label>
        <select id="org-role" value={filters.role} onChange={(event) => setFilters({ ...filters, role: event.target.value })} className="rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm">
          <option value="">All types</option><option value="DONOR">Donor</option><option value="NGO">NGO</option>
        </select>
        <label className="sr-only" htmlFor="org-status">Verification status</label>
        <select id="org-status" value={filters.verificationStatus} onChange={(event) => setFilters({ ...filters, verificationStatus: event.target.value })} className="rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm">
          <option value="">All statuses</option><option value="PENDING">Pending</option><option value="VERIFIED">Verified</option><option value="REJECTED">Rejected</option>
        </select>
        <button className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900">
          <Search size={16} aria-hidden="true" /> Search
        </button>
      </form>

      {notice && <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900" role="status">{notice}</p>}
      {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</p>}
      <div className="mt-5">
        {isLoading ? (
          <p className="flex items-center gap-2 py-10 text-stone-600" role="status"><LoaderCircle size={18} className="animate-spin" /> Loading organisations…</p>
        ) : (
          <ResponsiveTable columns={columns} rows={result.items} emptyMessage="No organisations match these filters." />
        )}
      </div>
      <div className="mt-4 flex items-center justify-between text-sm text-stone-600">
        <span>{result.pagination.total} organisation(s)</span>
        <div className="flex gap-2">
          <button type="button" disabled={result.pagination.page <= 1 || isLoading} onClick={() => changePage(result.pagination.page - 1)} className="rounded-lg border border-stone-300 bg-white px-3 py-2 disabled:opacity-50">Previous</button>
          <span className="px-2 py-2">Page {result.pagination.page} of {Math.max(result.pagination.pages, 1)}</span>
          <button type="button" disabled={result.pagination.page >= result.pagination.pages || isLoading} onClick={() => changePage(result.pagination.page + 1)} className="rounded-lg border border-stone-300 bg-white px-3 py-2 disabled:opacity-50">Next</button>
        </div>
      </div>

      {selected && !decision && (
        <ConfirmDialog title={selected.name} description={`${selected.user?.role === 'NGO' ? 'NGO' : 'Donor'} · ${selected.city}`} confirmLabel="Close" onConfirm={() => setSelected(null)} onCancel={() => setSelected(null)}>
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div><dt className="text-stone-500">Contact</dt><dd>{selected.user?.name} · {selected.user?.email}</dd></div>
            <div><dt className="text-stone-500">Phone</dt><dd>{selected.phone || '—'}</dd></div>
            <div className="sm:col-span-2"><dt className="text-stone-500">Address</dt><dd>{selected.address}, {selected.city}</dd></div>
            <div><dt className="text-stone-500">Coordinates</dt><dd>{selected.latitude}, {selected.longitude}</dd></div>
            <div><dt className="text-stone-500">Status</dt><dd><StatusBadge status={selected.verificationStatus} /></dd></div>
            {selected.verificationNote && <div className="sm:col-span-2"><dt className="text-stone-500">Review note</dt><dd>{selected.verificationNote}</dd></div>}
          </dl>
          {selected.verificationStatus === 'PENDING' && (
            <button type="button" onClick={() => { setDecision('VERIFIED'); setReason('') }} className="mt-5 rounded-xl bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900">Review request</button>
          )}
        </ConfirmDialog>
      )}
      {selected && decision && (
        <ConfirmDialog
          title={decision === 'VERIFIED' ? 'Approve organisation?' : 'Reject organisation?'}
          description={`Review the latest profile for ${selected.name}. The review applies only to the profile version loaded at ${formatDate(selected.updatedAt)}.`}
          confirmLabel={decision === 'VERIFIED' ? 'Approve' : 'Reject'}
          tone={decision === 'REJECTED' ? 'danger' : 'primary'}
          busy={isSaving}
          confirmDisabled={decision === 'REJECTED' && !reason.trim()}
          onConfirm={confirmReview}
          onCancel={() => { if (!isSaving) { setDecision(''); setReason('') } }}
        >
          <div className="flex gap-2">
            <button type="button" onClick={() => setDecision('VERIFIED')} className={`rounded-full px-3 py-1 text-xs font-semibold ${decision === 'VERIFIED' ? 'bg-emerald-800 text-white' : 'bg-stone-100 text-stone-700'}`}>Approve</button>
            <button type="button" onClick={() => setDecision('REJECTED')} className={`rounded-full px-3 py-1 text-xs font-semibold ${decision === 'REJECTED' ? 'bg-red-700 text-white' : 'bg-stone-100 text-stone-700'}`}>Reject</button>
          </div>
          {decision === 'REJECTED' && (
            <label htmlFor="rejection-reason" className="mt-4 block text-sm font-medium">
              Rejection reason
              <textarea id="rejection-reason" required rows={3} value={reason} onChange={(event) => setReason(event.target.value)} className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-2 outline-none focus:border-emerald-700" />
            </label>
          )}
          {error && <p className="mt-3 text-sm text-red-800" role="alert">{error}</p>}
        </ConfirmDialog>
      )}
    </AdminLayout>
  )
}
