export const roleDashboardRoutes = [
  { path: '/donor/dashboard', role: 'DONOR' },
  { path: '/ngo/dashboard', role: 'NGO' },
  { path: '/volunteer/dashboard', role: 'VOLUNTEER' },
  { path: '/admin/dashboard', role: 'ADMIN' },
]

export function getDashboardPath(role) {
  return roleDashboardRoutes.find((route) => route.role === role)?.path || '/'
}
