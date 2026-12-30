import { LogOut } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

const links = [
  ['/admin/dashboard', 'Overview'],
  ['/admin/organisations', 'Organisations'],
  ['/admin/users', 'Users'],
  ['/admin/donations', 'Donations'],
]

export default function AdminLayout({ children }) {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [logoutError, setLogoutError] = useState('')

  async function signOut() {
    setLogoutError('')
    try {
      await logout()
      navigate('/login', { replace: true })
    } catch {
      setLogoutError('Unable to log out. Please try again.')
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f6f1] px-4 py-5 text-stone-900 sm:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <Link className="font-semibold tracking-tight text-emerald-900" to="/admin/dashboard">
            FoodBridge <span className="font-normal text-stone-500">/ Admin</span>
          </Link>
          <nav aria-label="Admin navigation" className="flex flex-wrap gap-2">
            {links.map(([to, label]) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `rounded-full px-4 py-2 text-sm font-medium ${
                    isActive
                      ? 'bg-emerald-800 text-white'
                      : 'bg-white text-stone-700 hover:bg-emerald-50'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <button
            type="button"
            onClick={signOut}
            className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-4 py-2 text-sm font-medium hover:border-emerald-700"
          >
            <LogOut size={16} aria-hidden="true" /> Log out
          </button>
        </header>
        {logoutError && <p className="mt-3 text-right text-sm text-red-800" role="alert">{logoutError}</p>}
        <div className="py-8">{children}</div>
      </div>
    </main>
  )
}
