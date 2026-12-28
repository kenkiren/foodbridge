import api from './api'

export async function registerAccount(values) {
  const { data } = await api.post('/auth/register', values)
  return data
}

export async function loginAccount(values) {
  const { data } = await api.post('/auth/login', values)
  return data.user
}

export async function getCurrentUser() {
  const { data } = await api.get('/auth/me')
  return data.user
}

export async function logoutAccount() {
  const { data } = await api.post('/auth/logout')
  return data
}

export async function getMyOrganisation() {
  const { data } = await api.get('/organisations/me')
  return data.organisation
}

export async function updateMyOrganisation(values) {
  const { data } = await api.patch('/organisations/me', values)
  return data
}

export async function resubmitMyOrganisation() {
  const { data } = await api.post('/organisations/me/resubmit')
  return data
}

export async function getAdminStatistics() {
  const { data } = await api.get('/admin/stats')
  return data.statistics
}

export async function getAdminOrganisations(params) {
  const { data } = await api.get('/admin/organisations', { params })
  return data
}

export async function reviewAdminOrganisation(id, decision, reason, expectedUpdatedAt) {
  const { data } = await api.patch(`/admin/organisations/${id}/verify`, {
    decision,
    ...(reason ? { reason } : {}),
    expectedUpdatedAt,
  })
  return data
}

export async function getAdminUsers(params) {
  const { data } = await api.get('/admin/users', { params })
  return data
}

export async function updateAdminUserStatus(id, isActive) {
  const { data } = await api.patch(`/admin/users/${id}/status`, { isActive })
  return data
}
