import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import axios from 'axios'

interface AuthUser {
  id: string
  username: string
  role: 'player' | 'admin'
  balance: number
  avatar: string
}

interface AuthState {
  token: string | null
  user: AuthUser | null
  login: (username: string, password: string) => Promise<void>
  register: (username: string, password: string) => Promise<void>
  logout: () => void
  refreshUser: () => Promise<void>
}

const API = import.meta.env.VITE_API_URL || ''

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,

      login: async (username, password) => {
        const res = await axios.post(`${API}/api/auth/login`, { username, password })
        const { token, user } = res.data
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`
        set({ token, user })
      },

      register: async (username, password) => {
        const res = await axios.post(`${API}/api/auth/register`, { username, password })
        const { token, user } = res.data
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`
        set({ token, user })
      },

      logout: () => {
        delete axios.defaults.headers.common['Authorization']
        set({ token: null, user: null })
      },

      refreshUser: async () => {
        try {
          const res = await axios.get(`${API}/api/user/me`)
          set(state => ({ user: state.user ? { ...state.user, ...res.data } : res.data }))
        } catch {
          get().logout()
        }
      },
    }),
    {
      name: 'zjh-auth',
      onRehydrateStorage: () => state => {
        if (state?.token) {
          axios.defaults.headers.common['Authorization'] = `Bearer ${state.token}`
        }
      },
    }
  )
)
