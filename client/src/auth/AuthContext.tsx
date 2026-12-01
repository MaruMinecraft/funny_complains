import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { api, setTokens, hasTokens, getRefreshToken } from '../api/client'
import type { User } from '../types'

interface AuthResult { user: User; accessToken: string; refreshToken: string }
interface AuthContextValue {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue>(null!)
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(hasTokens())

  useEffect(() => {
    if (!hasTokens()) return
    api<User>('/api/auth/me')
      .then((r) => setUser(r.data))
      .catch(() => setTokens(null, null))
      .finally(() => setLoading(false))
  }, [])

  async function enter(path: string, body: object) {
    const r = await api<AuthResult>(path, { method: 'POST', body: JSON.stringify(body) })
    setTokens(r.data.accessToken, r.data.refreshToken)
    setUser(r.data.user)
  }

  const value: AuthContextValue = {
    user,
    loading,
    login: (email, password) => enter('/api/auth/login', { email, password }),
    register: (name, email, password) => enter('/api/auth/register', { name, email, password }),
    logout: async () => {
      await api('/api/auth/logout', { method: 'POST', body: JSON.stringify({ refreshToken: getRefreshToken() }) }).catch(() => {})
      setTokens(null, null)
      setUser(null)
    },
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}