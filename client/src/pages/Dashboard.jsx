import { useState } from 'react'
import { LogOut, ShieldCheck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

const roleLabels = {
  DONOR: 'Food donor',
  NGO: 'Non-profit organisation',
  VOLUNTEER: 'Volunteer',
  ADMIN: 'Administrator',
}

export default function Dashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')

  async function signOut() {
    setError('')
    try {
      await logout()
      navigate('/login', { replace: true })
    } catch {
      setError('Unable to log out right now. Please try again.')
    }
  }

  return (
    <main className="min-h-screen px-5 py-6 text-stone-900 sm:px-8">
      <header className="mx-auto flex max-w-5xl items-center justify-between">
        <a href="/" className="font-semibold tracking-tight text-emerald-900">FoodBridge</a>
        <button
          type="button"
          onClick={signOut}
          className="inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-medium hover:border-emerald-700"
        >
          <LogOut size={16} aria-hidden="true" /> Log out
        </button>
      </header>
      <section className="mx-auto mt-12 max-w-5xl rounded-3xl border border-stone-200 bg-white p-7 shadow-sm sm:p-10">
        <p className="text-sm font-medium text-emerald-800">{roleLabels[user.role]}</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">
          Welcome, {user.name}
        </h1>
        <p className="mt-3 max-w-xl leading-7 text-stone-600">
          Your FoodBridge account is ready. Dashboard tools will be added in a future step.
        </p>
        {user.organisation && (
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <ShieldCheck size={17} aria-hidden="true" />
              Organisation verification: {user.organisation.verificationStatus.toLowerCase()}
            </div>
            <Link
              to={user.role === 'DONOR' ? '/donor/organisation' : '/ngo/organisation'}
              className="rounded-xl border border-emerald-800 px-4 py-3 text-sm font-semibold text-emerald-900 hover:bg-emerald-50"
            >
              Manage organisation profile
            </Link>
          </div>
        )}
        {(user.role === 'DONOR' || user.role === 'NGO') && (
          <Link
            to={user.role === 'DONOR' ? '/donor/donations' : '/ngo/donations'}
            className="mt-4 inline-flex rounded-xl bg-emerald-800 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-900"
          >
            {user.role === 'DONOR' ? 'Manage donations' : 'Discover donations'}
          </Link>
        )}
        {error && <p className="mt-4 text-sm text-red-800" role="alert">{error}</p>}
        <p className="mt-6 rounded-xl bg-stone-100 p-4 text-sm leading-6 text-stone-600">
          Prototype disclaimer: donor-provided food details are not independently verified food safety information.
        </p>
      </section>
    </main>
  )
}
