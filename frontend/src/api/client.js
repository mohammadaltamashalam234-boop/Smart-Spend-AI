import { useAuth } from '../store/auth'

const BASE = import.meta.env.VITE_API_URL || ''

export class ApiError extends Error {
  constructor(message, status, errors) { super(message); this.status = status; this.errors = errors || [] }
}

function headers(extra = {}) {
  const token = useAuth.getState().token
  return { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...extra }
}

async function parse(res) {
  if (res.status === 204) return null
  const ct = res.headers.get('content-type') || ''
  return ct.includes('json') ? res.json() : res.text()
}

export async function request(method, path, body) {
  let res
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers: headers(body ? { 'Content-Type': 'application/json' } : {}),
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError('Cannot reach the server. Is the backend running?', 0)
  }
  if (res.status === 401 && useAuth.getState().token && !path.startsWith('/api/auth/login')) {
    useAuth.getState().logoutLocal()
  }
  const data = await parse(res)
  if (!res.ok) {
    const msg = typeof data === 'object' && data?.detail ? data.detail : `Request failed (${res.status})`
    const fields = data?.errors?.map((e) => `${e.field}: ${e.message}`).join('; ')
    throw new ApiError(fields ? `${msg} - ${fields}` : msg, res.status, data?.errors)
  }
  return data
}

export const api = {
  get: (p) => request('GET', p),
  post: (p, b) => request('POST', p, b ?? {}),
  put: (p, b) => request('PUT', p, b),
  del: (p) => request('DELETE', p),
  async download(path, filename) {
    const res = await fetch(`${BASE}${path}`, { headers: headers() })
    if (!res.ok) throw new ApiError('Export failed', res.status)
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = filename; a.click()
    URL.revokeObjectURL(url)
  },
}

export const qs = (obj) => {
  const p = new URLSearchParams()
  Object.entries(obj).forEach(([k, v]) => { if (v !== '' && v !== null && v !== undefined) p.set(k, v) })
  const s = p.toString()
  return s ? `?${s}` : ''
}
