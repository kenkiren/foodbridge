import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { LoaderCircle, LogIn } from 'lucide-react'
import AuthLayout from '../../components/AuthLayout'
import PasswordField from '../../components/PasswordField'
import { useAuth } from '../../context/useAuth'
import { getDashboardPath } from '../../routes/roleRoutes'

export default function Login() {
  const { user, isLoading: authLoading, login } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const notice = location.state?.notice

  if (!authLoading && user) {
    return <Navigate to={getDashboardPath(user.role)} replace />
  }

  function update(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)
    try {
      const currentUser = await login({
        email: form.email.trim().toLowerCase(),
        password: form.password,
      })
      navigate(getDashboardPath(currentUser.role), { replace: true })
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to log in. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      description="Log in to your FoodBridge account."
      footer={
        <p className="text-center text-sm text-stone-600">
          New to FoodBridge?{' '}
          <Link className="font-semibold text-emerald-800 hover:underline" to="/register">
            Create an account
          </Link>
        </p>
      }
    >
      {notice && (
        <p className="mb-5 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900" role="status">
          {notice}
        </p>
      )}
      {error && (
        <p className="mb-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          {error}
        </p>
      )}
      <form className="space-y-5" onSubmit={submit}>
        <label className="block text-sm font-medium text-stone-700" htmlFor="email">
          Email address
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={form.email}
            onChange={update}
            className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
          />
        </label>
        <PasswordField
          name="password"
          autoComplete="current-password"
          required
          value={form.password}
          onChange={update}
        />
        <button
          type="submit"
          disabled={isSubmitting || authLoading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 font-semibold text-white transition hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? <LoaderCircle className="animate-spin" size={18} /> : <LogIn size={18} />}
          {isSubmitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>
    </AuthLayout>
  )
}
