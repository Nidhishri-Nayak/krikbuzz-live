import axios from 'axios'

const BASE = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}/api`
  : '/api'

const api = axios.create({
  baseURL: BASE,
  headers: { 'Content-Type': 'application/json' },
  timeout: 10000,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('krikbuzz_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => {
    // A wrong API address often returns a web page instead of data
    if (typeof res.data !== 'object' || res.data === null) {
      return Promise.reject(new Error(`API did not return JSON: ${res.config.url}. Check VITE_API_URL.`))
    }
    return res
  },
  (err) => {
    if (err.response?.status === 401) {
      const url = err.config?.url || ''
      const isAuthRoute = url.includes('/auth/')
      if (isAuthRoute) {
        localStorage.removeItem('krikbuzz_token')
        localStorage.removeItem('krikbuzz_user')
      }
    }
    return Promise.reject(err)
  }
)

export default api
