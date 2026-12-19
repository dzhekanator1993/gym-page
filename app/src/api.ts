/// <reference types="vite/client" />

const API_URL = ((import.meta as { env?: { VITE_API_URL?: string } }).env?.VITE_API_URL || '').replace(/\/$/, '')

const TOKEN_KEY = 'terny-token'

function getToken(): string | null {
  if (typeof localStorage === 'undefined') return null
  return localStorage.getItem(TOKEN_KEY)
}

function setToken(token: string | null): void {
  if (typeof localStorage === 'undefined') return
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

interface ApiOptions extends RequestInit {
  body?: string
}

async function apiRequest<T = unknown>(path: string, options: ApiOptions = {}): Promise<T> {
  const token = getToken()
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error((data as { message?: string }).message || 'Помилка сервера')
  return data as T
}

export { apiRequest, getToken, setToken, TOKEN_KEY, API_URL }
export type { ApiOptions }
