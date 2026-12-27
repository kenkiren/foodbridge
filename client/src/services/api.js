import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: {
    'X-Foodbridge-Request': '1',
  },
})

export default api
