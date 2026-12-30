import { useEffect, useState } from 'react'
import axios from 'axios'
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom'
import { ArrowRight, HeartHandshake, Leaf } from 'lucide-react'
import { AuthProvider } from './context/AuthContext'
import { useAuth } from './context/useAuth'
import ProtectedRoute from './routes/ProtectedRoute'
import Login from './pages/public/Login'
import Register from './pages/public/Register'
import Unauthorized from './pages/public/Unauthorized'
import Dashboard from './pages/Dashboard'
import { roleDashboardRoutes } from './routes/roleRoutes'
import OrganisationProfile from './pages/OrganisationProfile'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminOrganisations from './pages/admin/AdminOrganisations'
import AdminUsers from './pages/admin/AdminUsers'
import AdminDonations from './pages/admin/AdminDonations'
import MyDonations from './pages/donor/MyDonations'
import DonationEditor from './pages/donor/DonationEditor'
import DonationDetails from './pages/donor/DonationDetails'
import DiscoverDonations from './pages/ngo/DiscoverDonations'
import NgoDonationDetails from './pages/ngo/DonationDetails'

function WelcomePage() {
  const [connection, setConnection] = useState('checking')
  const { user, isLoading } = useAuth()

  useEffect(() => {
    let active = true

    axios
      .get('/api/health')
      .then(({ data }) => {
        if (active) setConnection(data.success ? 'connected' : 'error')
      })
      .catch(() => {
        if (active) setConnection('error')
      })

    return () => {
      active = false
    }
  }, [])

  const statusLabel = {
    checking: 'Checking connection',
    connected: 'Backend connected',
    error: 'Backend unavailable',
  }[connection]

  return (
    <main className="min-h-screen px-6 py-6 text-stone-900 sm:px-10 lg:px-16">
      <header className="mx-auto flex max-w-6xl items-center justify-between">
        <a href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-800 text-white">
            <Leaf size={19} aria-hidden="true" />
          </span>
          FoodBridge
        </a>
        {!isLoading && (
          <Link
            to={user ? roleDashboardRoutes.find(({ role }) => role === user.role)?.path || '/' : '/login'}
            className="rounded-full border border-emerald-900/15 bg-white px-4 py-2 text-sm font-medium text-emerald-900 hover:bg-emerald-50"
          >
            {user ? 'My dashboard' : 'Log in'}
          </Link>
        )}
      </header>

      <section className="mx-auto grid min-h-[calc(100vh-5rem)] max-w-6xl items-center gap-12 py-16 lg:grid-cols-[1.2fr_0.8fr]">
        <div>
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-900/10 bg-white/70 px-4 py-2 text-sm text-emerald-900">
            <HeartHandshake size={16} aria-hidden="true" />
            A little less waste, a lot more care
          </p>
          <h1 className="max-w-2xl text-5xl font-semibold leading-[1.06] tracking-tight sm:text-6xl lg:text-7xl">
            Surplus food can make a <span className="text-emerald-800">difference.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-stone-600">
            FoodBridge is getting ready to connect extra food with the people and
            communities who can use it.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <a
              href="#connection"
              className="inline-flex items-center gap-2 rounded-full bg-emerald-800 px-6 py-3 font-medium text-white transition hover:bg-emerald-900"
            >
              Explore the project <ArrowRight size={17} aria-hidden="true" />
            </a>
            <Link
              to="/register"
              className="inline-flex items-center rounded-full border border-emerald-900/15 bg-white px-6 py-3 font-medium text-emerald-900 transition hover:bg-emerald-50"
            >
              Join FoodBridge
            </Link>
          </div>
        </div>

        <aside
          id="connection"
          className="rounded-3xl border border-stone-200 bg-white p-7 shadow-sm sm:p-9"
        >
          <div className="flex size-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-900">
            <Leaf size={23} aria-hidden="true" />
          </div>
          <h2 className="mt-6 text-2xl font-semibold tracking-tight">
            A fresh start
          </h2>
          <p className="mt-3 leading-7 text-stone-600">
            The foundation is in place. We’re building a simple way to bring
            neighbors together around good food.
          </p>
          <div className="mt-8 flex items-center gap-3 border-t border-stone-100 pt-5">
            <span
              className={`size-2.5 rounded-full ${
                connection === 'connected'
                  ? 'bg-emerald-500'
                  : connection === 'error'
                    ? 'bg-red-500'
                    : 'animate-pulse bg-amber-500'
              }`}
            />
            <span className="text-sm font-medium text-stone-700" role="status">
              {statusLabel}
            </span>
          </div>
        </aside>
      </section>
    </main>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<WelcomePage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/unauthorized" element={<Unauthorized />} />
          <Route element={<ProtectedRoute />}>
            {roleDashboardRoutes.map(({ path, role }) => (
              role === 'ADMIN' ? null : (
                <Route
                  key={path}
                  path={path}
                  element={
                    <ProtectedRoute allowedRoles={[role]}>
                      <Dashboard />
                    </ProtectedRoute>
                  }
                />
              )
            ))}
            <Route
              path="/donor/organisation"
              element={<ProtectedRoute allowedRoles={['DONOR']}><OrganisationProfile /></ProtectedRoute>}
            />
            <Route
              path="/ngo/organisation"
              element={<ProtectedRoute allowedRoles={['NGO']}><OrganisationProfile /></ProtectedRoute>}
            />
            <Route
              path="/donor/donations"
              element={<ProtectedRoute allowedRoles={['DONOR']}><MyDonations /></ProtectedRoute>}
            />
            <Route
              path="/donor/donations/new"
              element={<ProtectedRoute allowedRoles={['DONOR']}><DonationEditor /></ProtectedRoute>}
            />
            <Route
              path="/donor/donations/:id/edit"
              element={<ProtectedRoute allowedRoles={['DONOR']}><DonationEditor /></ProtectedRoute>}
            />
            <Route
              path="/donor/donations/:id"
              element={<ProtectedRoute allowedRoles={['DONOR']}><DonationDetails /></ProtectedRoute>}
            />
            <Route
              path="/ngo/donations"
              element={<ProtectedRoute allowedRoles={['NGO']}><DiscoverDonations /></ProtectedRoute>}
            />
            <Route
              path="/ngo/donations/:id"
              element={<ProtectedRoute allowedRoles={['NGO']}><NgoDonationDetails /></ProtectedRoute>}
            />
            <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
              <Route path="/admin/dashboard" element={<AdminDashboard />} />
              <Route path="/admin/organisations" element={<AdminOrganisations />} />
              <Route path="/admin/users" element={<AdminUsers />} />
              <Route path="/admin/donations" element={<AdminDonations />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
