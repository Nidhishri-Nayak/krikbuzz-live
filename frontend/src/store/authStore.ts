import { create } from 'zustand'
import { User } from '../types'
import api from '../utils/api'

interface AuthState {
  user: User | null
  token: string | null
  isLoading: boolean
  error: string | null
  login: (email: string, password: string) => Promise<void>
  signup: (email: string, password: string, name: string) => Promise<void>
  logout: () => void
  clearError: () => void
}

const stored = localStorage.getItem('krikbuzz_user')
const storedUser = stored ? JSON.parse(stored) : null
const storedToken = localStorage.getItem('krikbuzz_token')

export const useAuthStore = create<AuthState>((set) => ({
  user: storedUser,
  token: storedToken,
  isLoading: false,
  error: null,

  login: async (email, password) => {
    set({ isLoading: true, error: null })
    try {
      const { data } = await api.post('/auth/login', { email, password })
      localStorage.setItem('krikbuzz_token', data.token)
      localStorage.setItem('krikbuzz_user', JSON.stringify(data.user))
      set({ user: data.user, token: data.token, isLoading: false })
    } catch (err: any) {
      set({ error: err.response?.data?.detail || 'Login failed', isLoading: false })
      throw err
    }
  },

  signup: async (email, password, name) => {
    set({ isLoading: true, error: null })
    try {
      const { data } = await api.post('/auth/signup', { email, password, name })
      localStorage.setItem('krikbuzz_token', data.token)
      localStorage.setItem('krikbuzz_user', JSON.stringify(data.user))
      set({ user: data.user, token: data.token, isLoading: false })
    } catch (err: any) {
      set({ error: err.response?.data?.detail || 'Signup failed', isLoading: false })
      throw err
    }
  },

  logout: () => {
    localStorage.removeItem('krikbuzz_token')
    localStorage.removeItem('krikbuzz_user')
    set({ user: null, token: null })
  },

  clearError: () => set({ error: null }),
}))
