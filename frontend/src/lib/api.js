const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000').replace(/\/$/, '')

export class ApiError extends Error {
  constructor(message, status = 0, payload = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.payload = payload
  }
}

export async function api(path, options = {}) {
  const token = localStorage.getItem('sma_access_token')
  const headers = new Headers(options.headers || {})
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData
  if (options.body && !isFormData && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  if (token && !headers.has('Authorization')) headers.set('Authorization', `Bearer ${token}`)

  let response
  try {
    response = await fetch(`${API_BASE}${path}`, { ...options, headers })
  } catch {
    throw new ApiError('تعذر الاتصال بالخادم. تأكد أن الـBackend يعمل.', 0)
  }

  const payload = await response.json().catch(() => null)
  if (response.status === 401 && token) {
    localStorage.removeItem('sma_access_token')
    localStorage.removeItem('sma_user')
    window.dispatchEvent(new CustomEvent('sma:unauthorized'))
  }
  if (!response.ok) {
    throw new ApiError(payload?.message || `Request failed (${response.status})`, response.status, payload)
  }
  return payload
}

export const jsonBody = (value) => JSON.stringify(value)
export const queryString = (values) => new URLSearchParams(values).toString()
export const getApiBase = () => API_BASE
