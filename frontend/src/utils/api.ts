import axios from 'axios'

const BASE = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}/api`
  : '/api'

const api = axios.create({
  baseURL: BASE,
  headers: { 'Content-Type': 'application/json' },
})

// Auto-attach JWT
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('krikbuzz_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Only logout on 401 for auth-required actions, not for public endpoints
api.interceptors.response.use(
  (res) => res,
  (err) => {
    // Don't redirect on public endpoint 401s
    const url = err.config?.url || ''
    const isPublic = ['/matches', '/health', '/ask', '/chat', '/leaderboard', '/balls', '/pulse', '/events', '/summary'].some(p => url.includes(p))
    if (err.response?.status === 401 && !isPublic) {
      localStorage.removeItem('krikbuzz_token')
      localStorage.removeItem('krikbuzz_user')
    }
    return Promise.reject(err)
  }
)

export default api
