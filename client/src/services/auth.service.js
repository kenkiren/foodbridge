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
