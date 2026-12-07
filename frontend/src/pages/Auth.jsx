import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { Field } from '../components/ui'
import { useAuth } from '../store/auth'
import { toast } from '../store/toast'
import { isEmail, passwordError, required } from '../utils/validate'

function Shell({ title, subtitle, children, footer }) {
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="card w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="text-3xl">💸</div>
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="text-sm text-slate-500">{subtitle}</p>
        </div>
        {children}
        <p className="mt-5 text-center text-sm text-slate-500">{footer}</p>
      </div>
    </div>
  )
}

export function Login() {
  const [f, setF] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const { token, setSession } = useAuth()
  const nav = useNavigate()
  if (token) return <Navigate to="/" replace />

  const submit = async (e) => {
    e.preventDefault()
    const er = {}
    if (!isEmail(f.email)) er.email = 'Enter a valid email address'
    if (!f.password) er.password = 'Password is required'
    setErrors(er)
    if (Object.keys(er).length) return
    setBusy(true)
    try {
      const r = await api.post('/api/auth/login', f)
      setSession(r.access_token, r.user)
      toast.success('Welcome back!')
      nav('/')
    } catch (err) { setErrors({ form: err.message }) } finally { setBusy(false) }
  }

  return (
    <Shell title="Sign in" subtitle="Welcome back to SmartSpend AI" footer={<>New here? <Link className="text-brand-600" to="/register">Create an account</Link></>}>
      <form onSubmit={submit} noValidate>
        {errors.form && <p role="alert" className="mb-3 rounded-lg bg-red-50 p-2 text-sm text-red-700">{errors.form}</p>}
        <Field label="Email" htmlFor="email" error={errors.email}><input id="email" className="input" type="email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        <Field label="Password" htmlFor="password" error={errors.password}><input id="password" className="input" type="password" autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Signing in...' : 'Sign in'}</button>
      </form>
    </Shell>
  )
}

export function Register() {
  const [f, setF] = useState({ full_name: '', email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const { token, setSession } = useAuth()
  const nav = useNavigate()
  if (token) return <Navigate to="/" replace />

  const submit = async (e) => {
    e.preventDefault()
    const er = {}
    if (required(f.full_name)) er.full_name = 'Name is required'
    if (!isEmail(f.email)) er.email = 'Enter a valid email address'
    const pe = passwordError(f.password); if (pe) er.password = pe
    setErrors(er)
    if (Object.keys(er).length) return
    setBusy(true)
    try {
      const r = await api.post('/api/auth/register', f)
      setSession(r.access_token, r.user)
      toast.success('Account created')
      nav('/')
    } catch (err) { setErrors({ form: err.message }) } finally { setBusy(false) }
  }

  return (
    <Shell title="Create account" subtitle="Start tracking your money with AI" footer={<>Already registered? <Link className="text-brand-600" to="/login">Sign in</Link></>}>
      <form onSubmit={submit} noValidate>
        {errors.form && <p role="alert" className="mb-3 rounded-lg bg-red-50 p-2 text-sm text-red-700">{errors.form}</p>}
        <Field label="Full name" htmlFor="name" error={errors.full_name}><input id="name" className="input" value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} /></Field>
        <Field label="Email" htmlFor="email" error={errors.email}><input id="email" className="input" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        <Field label="Password" htmlFor="password" error={errors.password}><input id="password" className="input" type="password" autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Creating...' : 'Create account'}</button>
      </form>
    </Shell>
  )
}
