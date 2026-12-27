import { Link } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { useAuth } from '../../context/useAuth'
import { getDashboardPath } from '../../routes/roleRoutes'

export default function Unauthorized() {
  const { user } = useAuth()

  return (
    <main className="grid min-h-screen place-items-center px-6 text-center">
      <section className="max-w-md rounded-3xl border border-stone-200 bg-white p-8 shadow-sm">
        <ShieldAlert className="mx-auto text-emerald-800" size={40} aria-hidden="true" />
        <h1 className="mt-5 text-2xl font-semibold">You don’t have access to this page</h1>
        <p className="mt-3 text-stone-600">
          Sign in with an account that has the appropriate role to continue.
        </p>
        <Link
          to={user ? getDashboardPath(user.role) : '/login'}
          className="mt-6 inline-flex rounded-xl bg-emerald-800 px-5 py-3 font-semibold text-white hover:bg-emerald-900"
        >
          Return to your account
        </Link>
      </section>
    </main>
  )
}
