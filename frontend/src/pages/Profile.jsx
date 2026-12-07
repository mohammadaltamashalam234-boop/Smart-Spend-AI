import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { useAsync } from '../components/useAsync'
import { ConfirmDialog, Field, PageHeader } from '../components/ui'
import { useAuth } from '../store/auth'
import { toast } from '../store/toast'
import { passwordError, required } from '../utils/validate'

const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'JPY', 'AUD', 'CAD', 'AED', 'SGD']

export default function Profile() {
  const { user, setUser, logoutLocal } = useAuth()
  const nav = useNavigate()
  const [f, setF] = useState({ full_name: user.full_name, currency: user.currency, theme: user.theme })
  const [pw, setPw] = useState({ current_password: '', new_password: '' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const integ = useAsync(() => api.get('/api/integrations/status'), [])

  const save = async (e) => {
    e.preventDefault()
    if (required(f.full_name)) return setErrors({ name: 'Name is required' })
    setErrors({}); setBusy(true)
    try { setUser(await api.put('/api/profile', f)); toast.success('Profile saved') } catch (err) { toast.error(err.message) } finally { setBusy(false) }
  }
  const changePw = async (e) => {
    e.preventDefault()
    const er = {}
    if (!pw.current_password) er.current = 'Enter your current password'
    const pe = passwordError(pw.new_password); if (pe) er.next = pe
    setErrors(er)
    if (Object.keys(er).length) return
    try { await api.post('/api/profile/change-password', pw); setPw({ current_password: '', new_password: '' }); toast.success('Password changed') } catch (err) { toast.error(err.message) }
  }
  const testN8n = async () => {
    try { const r = await api.post('/api/integrations/n8n/test'); r.sent ? toast.success('Test alert delivered to n8n') : toast.error(r.configured ? 'n8n webhook did not respond' : 'N8N_WEBHOOK_URL is not configured in .env') } catch (err) { toast.error(err.message) }
  }
  const del = async () => { try { await api.del('/api/profile'); logoutLocal(); nav('/register') } catch (err) { toast.error(err.message) } }

  return (
    <>
      <PageHeader title="Profile & Settings" subtitle={user.email} />
      <div className="grid gap-4 lg:grid-cols-2">
        <form className="card" onSubmit={save} noValidate>
          <h3 className="mb-3 font-semibold">Profile</h3>
          <Field label="Full name" htmlFor="pname" error={errors.name}><input id="pname" className="input" value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} /></Field>
          <Field label="Currency" htmlFor="cur"><select id="cur" className="input" value={f.currency} onChange={(e) => setF({ ...f, currency: e.target.value })}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Theme" htmlFor="theme"><select id="theme" className="input" value={f.theme} onChange={(e) => setF({ ...f, theme: e.target.value })}><option value="light">Light</option><option value="dark">Dark</option></select></Field>
          <button className="btn-primary" disabled={busy}>{busy ? 'Saving...' : 'Save changes'}</button>
        </form>
        <form className="card" onSubmit={changePw} noValidate>
          <h3 className="mb-3 font-semibold">Change password</h3>
          <Field label="Current password" htmlFor="cpw" error={errors.current}><input id="cpw" type="password" className="input" value={pw.current_password} onChange={(e) => setPw({ ...pw, current_password: e.target.value })} /></Field>
          <Field label="New password" htmlFor="npw" error={errors.next}><input id="npw" type="password" className="input" value={pw.new_password} onChange={(e) => setPw({ ...pw, new_password: e.target.value })} /></Field>
          <button className="btn-primary">Update password</button>
        </form>
        <div className="card">
          <h3 className="mb-3 font-semibold">AI & integrations</h3>
          {integ.data && (
            <ul className="space-y-1 text-sm">
              <li>LLM mode: <b>{integ.data.llm_mode}</b></li>
              <li>n8n webhook: <b>{integ.data.n8n_configured ? 'configured' : 'not configured'}</b></li>
              <li className="text-xs text-slate-500">MCP: {integ.data.mcp}</li>
              <li className="text-xs text-slate-500">OpenClaw: {integ.data.openclaw}</li>
            </ul>
          )}
          <button className="btn-ghost mt-3" onClick={testN8n}>Send test alert to n8n</button>
        </div>
        <div className="card border-red-200">
          <h3 className="mb-2 font-semibold text-red-600">Danger zone</h3>
          <p className="mb-3 text-sm text-slate-500">Deleting your account permanently removes all your transactions, budgets and AI conversations.</p>
          <button className="btn-danger" onClick={() => setConfirm(true)}>Delete account</button>
        </div>
      </div>
      {confirm && <ConfirmDialog title="Delete your account?" message="This permanently deletes all of your data and cannot be undone." confirmLabel="Delete forever" onConfirm={del} onCancel={() => setConfirm(false)} />}
    </>
  )
}
