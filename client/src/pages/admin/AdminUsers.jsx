import { useEffect, useState } from 'react'
import { LoaderCircle, Search } from 'lucide-react'
import AdminLayout from '../../components/AdminLayout'
import ConfirmDialog from '../../components/ConfirmDialog'
import ResponsiveTable from '../../components/ResponsiveTable'
import StatusBadge from '../../components/StatusBadge'
import { useAuth } from '../../context/useAuth'
import { getAdminUsers, updateAdminUserStatus } from '../../services/auth.service'

const emptyResult = { items: [], pagination: { page: 1, limit: 20, total: 0, pages: 0 } }

export default function AdminUsers() {
  const { user: currentUser } = useAuth()
  const [result, setResult] = useState(emptyResult)
  const [filters, setFilters] = useState({ search: '', role: '', isActive: '' })
  const [query, setQuery] = useState({})
  const [refreshKey, setRefreshKey] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [selected, setSelected] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true
    getAdminUsers({ page: 1, limit: 20, ...query })
      .then((response) => {
        if (active) setResult(response)
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Unable to load users.')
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
    const next = Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== ''))
    setQuery(next)
  }

  function changePage(page) {
    const next = { ...query, page }
    setIsLoading(true)
    setError('')
    setQuery(next)
  }

  async function confirmStatusChange() {
    if (!selected) return
    setIsSaving(true)
    setError('')
    setIsLoading(true)
    try {
      await updateAdminUserStatus(selected.id, !selected.isActive)
      setNotice(`Account ${selected.isActive ? 'deactivated' : 'activated'} successfully.`)
      setSelected(null)
      setRefreshKey((current) => current + 1)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to update account status.')
    } finally {
      setIsSaving(false)
      setIsLoading(false)
    }
  }

  const columns = [
    {
      key: 'name',
      label: 'User',
      render: (item) => <div><p className="font-semibold text-stone-900">{item.name}</p><p className="mt-1 text-xs text-stone-500">{item.email}</p></div>,
    },
    { key: 'role', label: 'Role' },
    { key: 'status', label: 'Account status', render: (item) => <StatusBadge status={item.isActive ? 'ACTIVE' : 'INACTIVE'} /> },
    {
      key: 'actions',
      label: 'Actions',
      render: (item) => {
        const protectedAccount = item.role === 'ADMIN' || item.id === currentUser.id
        return (
          <button
            type="button"
            disabled={protectedAccount}
            onClick={() => setSelected(item)}
            className="font-semibold text-emerald-800 hover:underline disabled:cursor-not-allowed disabled:text-stone-400 disabled:no-underline"
            title={protectedAccount ? 'Administrator accounts cannot be changed here' : undefined}
          >
            {item.isActive ? 'Deactivate' : 'Activate'}
          </button>
        )
      },
    },
  ]

  return (
    <AdminLayout>
      <header>
        <p className="text-sm font-medium text-emerald-800">Account administration</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">Users</h1>
        <p className="mt-2 text-sm text-stone-600">Manage account access without deleting user records.</p>
      </header>
      <form onSubmit={search} className="mt-6 grid gap-3 rounded-2xl border border-stone-200 bg-white p-4 sm:grid-cols-[1fr_180px_180px_auto]">
        <label className="sr-only" htmlFor="user-search">Search users</label>
        <input id="user-search" value={filters.search} onChange={(event) => setFilters({ ...filters, search: event.target.value })} placeholder="Search name or email" className="rounded-xl border border-stone-300 px-4 py-2.5 text-sm outline-none focus:border-emerald-700" />
        <label className="sr-only" htmlFor="user-role">Filter role</label>
        <select id="user-role" value={filters.role} onChange={(event) => setFilters({ ...filters, role: event.target.value })} className="rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm">
          <option value="">All roles</option><option value="DONOR">Donor</option><option value="NGO">NGO</option><option value="VOLUNTEER">Volunteer</option><option value="ADMIN">Admin</option>
        </select>
        <label className="sr-only" htmlFor="user-status">Filter account status</label>
        <select id="user-status" value={filters.isActive} onChange={(event) => setFilters({ ...filters, isActive: event.target.value })} className="rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm">
          <option value="">All statuses</option><option value="true">Active</option><option value="false">Inactive</option>
        </select>
        <button className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900"><Search size={16} aria-hidden="true" /> Search</button>
      </form>

      {notice && <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900" role="status">{notice}</p>}
      {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</p>}
      <div className="mt-5">
        {isLoading ? (
          <p className="flex items-center gap-2 py-10 text-stone-600" role="status"><LoaderCircle size={18} className="animate-spin" /> Loading users…</p>
        ) : (
          <ResponsiveTable columns={columns} rows={result.items} emptyMessage="No users match these filters." />
        )}
      </div>
      <div className="mt-4 flex items-center justify-between text-sm text-stone-600">
        <span>{result.pagination.total} user(s)</span>
        <div className="flex gap-2">
          <button type="button" disabled={result.pagination.page <= 1 || isLoading} onClick={() => changePage(result.pagination.page - 1)} className="rounded-lg border border-stone-300 bg-white px-3 py-2 disabled:opacity-50">Previous</button>
          <span className="px-2 py-2">Page {result.pagination.page} of {Math.max(result.pagination.pages, 1)}</span>
          <button type="button" disabled={result.pagination.page >= result.pagination.pages || isLoading} onClick={() => changePage(result.pagination.page + 1)} className="rounded-lg border border-stone-300 bg-white px-3 py-2 disabled:opacity-50">Next</button>
        </div>
      </div>

      {selected && (
        <ConfirmDialog
          title={`${selected.isActive ? 'Deactivate' : 'Activate'} account?`}
          description={`${selected.name} (${selected.email}) will ${selected.isActive ? 'no longer be able to access protected APIs' : 'regain access to protected APIs'}. This does not delete the account or its history.`}
          confirmLabel={selected.isActive ? 'Deactivate account' : 'Activate account'}
          tone={selected.isActive ? 'danger' : 'primary'}
          busy={isSaving}
          onConfirm={confirmStatusChange}
          onCancel={() => { if (!isSaving) setSelected(null) }}
        />
      )}
    </AdminLayout>
  )
}
