export interface Meta { page: number; limit: number; total: number; pages: number }
export interface Envelope<T> { success: boolean; data: T; meta?: Meta }

let accessToken = localStorage.getItem('accessToken')
let refreshToken = localStorage.getItem('refreshToken')

export function setTokens(access: string | null, refresh: string | null) {
  accessToken = access
  refreshToken = refresh
  if (access && refresh) {
    localStorage.setItem('accessToken', access)
    localStorage.setItem('refreshToken', refresh)
  } else {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('refreshToken')
  }
}
export const hasTokens = () => !!refreshToken
export const getRefreshToken = () => refreshToken

function send(url: string, options: RequestInit) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`
  return fetch(url, { ...options, headers })
}

let refreshing: Promise<boolean> | null = null
function refresh(): Promise<boolean> {
  if (!refreshToken) return Promise.resolve(false)
  refreshing ??= fetch('/api/auth/refresh', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  })
    .then(async (res) => {
      if (!res.ok) { setTokens(null, null); return false }
      const json = await res.json()
      setTokens(json.data.accessToken, json.data.refreshToken)
      return true
    })
    .catch(() => false)
    .finally(() => { refreshing = null })
  return refreshing
}

export async function api<T>(url: string, options: RequestInit = {}): Promise<Envelope<T>> {
  let res = await send(url, options)
  if (res.status === 401 && refreshToken && !url.startsWith('/api/auth/') && (await refresh())) {
    res = await send(url, options)
  }
  const json = await res.json().catch(() => null)
  if (!res.ok) {
    const details = json?.error?.details?.map((d: { message: string }) => d.message).join('; ')
    throw new Error(details || json?.error?.message || 'Ошибка запроса')
  }
  return json as Envelope<T>
}