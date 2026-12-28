import { useEffect, useState } from 'react'
import { Building2, CircleUserRound, HandHeart, LoaderCircle, ShieldCheck, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import AdminLayout from '../../components/AdminLayout'
import { getAdminStatistics } from '../../services/auth.service'

const cards = [
  ['totalUsers', 'Registered users', Users],
  ['donorOrganisations', 'Donor organisations', Building2],
  ['ngoOrganisations', 'NGOs', HandHeart],
  ['volunteers', 'Volunteers', CircleUserRound],
  ['pendingOrganisations', 'Pending verification', ShieldCheck],
]

export default function AdminDashboard() {
  const [statistics, setStatistics] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getAdminStatistics()
      .then((result) => {
        if (active) setStatistics(result)
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Unable to load statistics.')
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <AdminLayout>
      <header>
        <p className="text-sm font-medium text-emerald-800">Administration</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">Overview</h1>
        <p className="mt-2 text-sm text-stone-600">Current account and verification totals.</p>
      </header>
      {error && <p className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-800" role="alert">{error}</p>}
      {!statistics && !error && (
        <p className="mt-8 flex items-center gap-2 text-stone-600" role="status">
          <LoaderCircle size={18} className="animate-spin" /> Loading statistics…
        </p>
      )}
      {statistics && (
        <section aria-label="Platform statistics" className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map(([key, label, Icon]) => (
            <article key={key} className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm text-stone-600">{label}</p>
                <Icon size={19} className="text-emerald-800" aria-hidden="true" />
              </div>
              <p className="mt-4 text-3xl font-semibold tabular-nums">{statistics[key]}</p>
            </article>
          ))}
        </section>
      )}
      <div className="mt-8 flex flex-wrap gap-3">
        <Link to="/admin/organisations" className="rounded-xl bg-emerald-800 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-900">
          Review organisations
        </Link>
        <Link to="/admin/users" className="rounded-xl border border-stone-300 bg-white px-5 py-3 text-sm font-semibold hover:bg-stone-50">
          Manage accounts
        </Link>
      </div>
    </AdminLayout>
  )
}
