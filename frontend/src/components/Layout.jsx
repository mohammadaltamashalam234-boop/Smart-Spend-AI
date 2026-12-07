import { useEffect, useState } from 'react'
import { NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { useAuth } from '../store/auth'
import { toast } from '../store/toast'
import { Toasts } from './ui'

const NAV = [
  ['/', 'Dashboard', '📊'], ['/income', 'Income', '💰'], ['/expenses', 'Expenses', '🧾'],
  ['/budgets', 'Budgets', '🎯'], ['/analytics', 'Analytics', '📈'], ['/assistant', 'AI Assistant', '🤖'],
  ['/profile', 'Profile & Settings', '⚙️'],
]

export function ProtectedRoute({ children }) {
  const token = useAuth((s) => s.token)
  return token ? children : <Navigate to="/login" replace />
}

function Bell() {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState([])
  const load = () => api.get('/api/notifications').then(setItems).catch(() => {})
  useEffect(() => { load() }, [])
  const unread = items.filter((n) => !n.is_read).length
  const readAll = async () => { await api.post('/api/notifications/read-all'); load() }
  return (
    <div className="relative">
      <button aria-label="Notifications" className="btn-ghost relative" onClick={() => { setOpen(!open); if (!open) load() }}>
        🔔{unread > 0 && <span className="absolute -right-1 -top-1 rounded-full bg-red-600 px-1.5 text-[10px] text-white">{unread}</span>}
      </button>
      {open && (
        <div className="card absolute right-0 z-40 mt-2 w-80 max-w-[85vw] !p-3">
          <div className="mb-2 flex items-center justify-between">
            <b className="text-sm">Notifications</b>
            {unread > 0 && <button className="text-xs text-brand-600" onClick={readAll}>Mark all read</button>}
          </div>
          {items.length === 0 && <p className="py-4 text-center text-sm text-slate-500">No alerts yet. Set a budget to get spending alerts.</p>}
          <ul className="max-h-72 space-y-2 overflow-y-auto">
            {items.map((n) => (
              <li key={n.id} className={`rounded-lg border p-2 text-xs ${n.is_read ? 'opacity-60' : ''} ${n.level === 'exceeded' ? 'border-red-300 bg-red-50 dark:bg-red-950' : 'border-amber-300 bg-amber-50 dark:bg-amber-950'}`}>
                <p className="font-semibold">{n.title}</p><p>{n.message}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

export default function Layout() {
  const { user, logoutLocal, setUser } = useAuth()
  const [menu, setMenu] = useState(false)
  const nav = useNavigate()
  useEffect(() => { document.documentElement.classList.toggle('dark', user?.theme === 'dark') }, [user?.theme])

  const toggleTheme = async () => {
    try { setUser(await api.put('/api/profile', { theme: user.theme === 'dark' ? 'light' : 'dark' })) } catch (e) { toast.error(e.message) }
  }
  const logout = async () => {
    try { await api.post('/api/auth/logout') } catch { /* token may already be invalid */ }
    logoutLocal(); nav('/login')
  }

  return (
    <div className="min-h-screen lg:flex">
      <aside className={`${menu ? 'block' : 'hidden'} fixed inset-y-0 left-0 z-40 w-64 border-r border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800 lg:static lg:block`}>
        <div className="mb-6 flex items-center gap-2 px-2 text-xl font-bold text-brand-600">💸 SmartSpend AI</div>
        <nav className="space-y-1" onClick={() => setMenu(false)}>
          {NAV.map(([to, label, icon]) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-brand-50 text-brand-700 dark:bg-slate-700 dark:text-white' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700'}`}>
              <span>{icon}</span>{label}
            </NavLink>
          ))}
        </nav>
      </aside>
      {menu && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setMenu(false)} />}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-800">
          <button aria-label="Open menu" className="btn-ghost lg:hidden" onClick={() => setMenu(true)}>☰</button>
          <span className="hidden text-sm text-slate-500 lg:block">Welcome back, <b>{user?.full_name}</b></span>
          <div className="flex items-center gap-2">
            <button aria-label="Toggle theme" className="btn-ghost" onClick={toggleTheme}>{user?.theme === 'dark' ? '☀️' : '🌙'}</button>
            <Bell />
            <button className="btn-ghost" onClick={logout}>Logout</button>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6"><Outlet /></main>
      </div>
      <Toasts />
    </div>
  )
}
