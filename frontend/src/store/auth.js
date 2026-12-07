import { create } from 'zustand'

const load = () => {
  try { return JSON.parse(localStorage.getItem('smartspend_auth')) || {} } catch { return {} }
}

export const useAuth = create((set, get) => ({
  token: load().token || null,
  user: load().user || null,
  setSession: (token, user) => {
    localStorage.setItem('smartspend_auth', JSON.stringify({ token, user }))
    set({ token, user })
  },
  setUser: (user) => {
    localStorage.setItem('smartspend_auth', JSON.stringify({ token: get().token, user }))
    set({ user })
  },
  logoutLocal: () => { localStorage.removeItem('smartspend_auth'); set({ token: null, user: null }) },
}))
