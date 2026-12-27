import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider } from '../context/AuthContext'
import Login from '../pages/public/Login'
import Register from '../pages/public/Register'
import ProtectedRoute from '../routes/ProtectedRoute'
import {
  getCurrentUser,
  loginAccount,
  logoutAccount,
  registerAccount,
} from '../services/auth.service'

vi.mock('../services/auth.service', () => ({
  getCurrentUser: vi.fn(),
  loginAccount: vi.fn(),
  logoutAccount: vi.fn(),
  registerAccount: vi.fn(),
}))

const roles = [
  ['DONOR', '/donor/dashboard'],
  ['NGO', '/ngo/dashboard'],
  ['VOLUNTEER', '/volunteer/dashboard'],
  ['ADMIN', '/admin/dashboard'],
]

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          {roles.map(([role, path]) => (
            <Route key={role} path={path} element={<DashboardDestination role={role} />} />
          ))}
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
}

function DashboardDestination({ role }) {
  const location = useLocation()
  return <h1>{role} dashboard at {location.pathname}</h1>
}

function renderProtected(initialPath, allowedRoles) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <AuthProvider>
        <Routes>
          <Route element={<ProtectedRoute allowedRoles={allowedRoles} />}>
            <Route path={initialPath} element={<h1>Protected content</h1>} />
          </Route>
          <Route path="/login" element={<h1>Login page</h1>} />
          <Route path="/unauthorized" element={<h1>Unauthorized page</h1>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
}

describe('authentication UI', () => {
  beforeEach(() => {
    getCurrentUser.mockRejectedValue(new Error('No active session'))
    loginAccount.mockReset()
    logoutAccount.mockReset()
    registerAccount.mockReset()
  })

  afterEach(() => cleanup())

  it.each(roles)('redirects a %s login to its dashboard', async (role, path) => {
    const user = userEvent.setup()
    loginAccount.mockResolvedValue({
      id: 'user-1',
      name: 'Asha Rao',
      email: 'asha@example.com',
      role,
    })
    renderLogin()

    await user.type(screen.getByLabelText('Email address'), 'asha@example.com')
    await user.type(screen.getByLabelText('Password'), 'a-secure-password')
    await user.click(screen.getByRole('button', { name: 'Log in' }))

    expect(
      await screen.findByRole('heading', { name: `${role} dashboard at ${path}` }),
    ).toBeTruthy()
  })

  it('restores an existing cookie session when the app loads again', async () => {
    const user = {
      id: 'user-2',
      name: 'Meera Joshi',
      email: 'meera@example.com',
      role: 'NGO',
    }
    getCurrentUser.mockResolvedValue(user)
    const firstRender = renderProtected('/ngo/dashboard', ['NGO'])
    expect(await screen.findByRole('heading', { name: 'Protected content' })).toBeTruthy()
    firstRender.unmount()

    renderProtected('/ngo/dashboard', ['NGO'])
    expect(await screen.findByRole('heading', { name: 'Protected content' })).toBeTruthy()
    expect(getCurrentUser).toHaveBeenCalledTimes(2)
  })

  it('denies a dashboard route when the authenticated role is different', async () => {
    getCurrentUser.mockResolvedValue({
      id: 'user-3',
      name: 'Ravi Kumar',
      email: 'ravi@example.com',
      role: 'VOLUNTEER',
    })
    renderProtected('/donor/dashboard', ['DONOR'])
    expect(await screen.findByRole('heading', { name: 'Unauthorized page' })).toBeTruthy()
  })

  it('shows organisation fields only for donor and NGO registrations', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/register']}>
        <Register />
      </MemoryRouter>,
    )

    expect(screen.getByLabelText('Organisation name')).toBeTruthy()
    await user.selectOptions(screen.getByLabelText('I’m joining as'), 'VOLUNTEER')
    expect(screen.queryByLabelText('Organisation name')).toBeNull()
    expect(screen.getByLabelText('City')).toBeTruthy()
    expect(screen.queryByLabelText('Address')).toBeNull()
    await user.selectOptions(screen.getByLabelText('I’m joining as'), 'NGO')
    expect(screen.getByLabelText('Organisation name')).toBeTruthy()
    expect(screen.getByLabelText('Address')).toBeTruthy()
  })
})
