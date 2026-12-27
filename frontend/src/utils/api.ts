import axios from 'axios'

const BASE = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}/api`
  : '/api'

const api = axios.create({
  baseURL: BASE,
  headers: { 'Content-Type': 'application/json' },
  timeout: 10000,
})

// Auto-attach JWT
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('krikbuzz_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Never redirect — just reject the error
api.interceptors.response.use(
  (res) => res,
  (err) => Promise.reject(err)
)

export default api
