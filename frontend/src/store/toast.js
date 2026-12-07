import { create } from 'zustand'

let id = 0
export const useToast = create((set) => ({
  toasts: [],
  push: (type, message) => {
    const t = { id: ++id, type, message }
    set((s) => ({ toasts: [...s.toasts, t] }))
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== t.id) })), 4000)
  },
  dismiss: (tid) => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== tid) })),
}))

export const toast = {
  success: (m) => useToast.getState().push('success', m),
  error: (m) => useToast.getState().push('error', m),
}
