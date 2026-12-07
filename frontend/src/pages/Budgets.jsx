import { useState } from 'react'
import { api, qs } from '../api/client'
import { useAsync } from '../components/useAsync'
import { ConfirmDialog, EmptyState, ErrorBox, Field, Modal, PageHeader, ProgressBar, Spinner } from '../components/ui'
import { useAuth } from '../store/auth'
import { toast } from '../store/toast'
import { currentMonthValue, money, parseMonth } from '../utils/format'
import { amountError } from '../utils/validate'

function BudgetForm({ month, categories, initial, onSaved, onClose }) {
  const [f, setF] = useState(initial || { category_id: '', amount: '', alert_threshold: 80 })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    const er = {}
    const ae = amountError(f.amount); if (ae) er.amount = ae
    const t = Number(f.alert_threshold); if (!(t >= 1 && t <= 100)) er.alert_threshold = 'Enter 1-100'
    setErrors(er)
    if (Object.keys(er).length) return
    setBusy(true)
    try {
      if (initial?.id) await api.put(`/api/budgets/${initial.id}`, { amount: f.amount, alert_threshold: t })
      else await api.post('/api/budgets', { ...parseMonth(month), category_id: f.category_id ? Number(f.category_id) : null, amount: f.amount, alert_threshold: t })
      toast.success(initial?.id ? 'Budget updated' : 'Budget created')
      onSaved()
    } catch (err) { toast.error(err.message) } finally { setBusy(false) }
  }
  return (
    <form onSubmit={submit} noValidate>
      {!initial?.id && <Field label="Applies to" htmlFor="cat"><select id="cat" className="input" value={f.category_id} onChange={(e) => setF({ ...f, category_id: e.target.value })}><option value="">Overall monthly budget</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>}
      <Field label="Budget amount" htmlFor="amount" error={errors.amount}><input id="amount" className="input" inputMode="decimal" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></Field>
      <Field label="Alert at (% used)" htmlFor="thr" error={errors.alert_threshold}><input id="thr" className="input" type="number" min="1" max="100" value={f.alert_threshold} onChange={(e) => setF({ ...f, alert_threshold: e.target.value })} /></Field>
      <div className="mt-4 flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" disabled={busy}>{busy ? 'Saving...' : 'Save'}</button></div>
    </form>
  )
}

export default function Budgets() {
  const cur = useAuth((s) => s.user?.currency)
  const [month, setMonth] = useState(currentMonthValue())
  const [edit, setEdit] = useState(null)
  const [del, setDel] = useState(null)
  const [busy, setBusy] = useState(false)
  const cats = useAsync(() => api.get('/api/categories'), [])
  const { data, loading, error, reload } = useAsync(() => api.get(`/api/budgets${qs(parseMonth(month))}`), [month])
  const alerts = (data || []).filter((b) => b.status !== 'ok')

  const remove = async () => {
    setBusy(true)
    try { await api.del(`/api/budgets/${del.id}`); toast.success('Budget deleted'); setDel(null); reload() } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  return (
    <>
      <PageHeader title="Budgets" subtitle="Set monthly and category limits, get alerted before you overspend">
        <input aria-label="Month" type="month" className="input !w-auto" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
        <button className="btn-primary" onClick={() => setEdit({})}>+ New budget</button>
      </PageHeader>
      {alerts.map((b) => (
        <div key={b.id} role="alert" className={`mb-3 rounded-lg border p-3 text-sm ${b.status === 'exceeded' ? 'border-red-300 bg-red-50 text-red-800' : 'border-amber-300 bg-amber-50 text-amber-800'}`}>
          {b.status === 'exceeded' ? '🚨 Budget exceeded' : '⚠️ Approaching limit'}: <b>{b.category_name || 'Overall budget'}</b> is at {b.percent_used}% ({money(b.spent, cur)} of {money(b.amount, cur)}).
        </div>
      ))}
      {loading && <Spinner />}
      {error && <ErrorBox message={error} onRetry={reload} />}
      {data && data.length === 0 && <div className="card"><EmptyState icon="🎯" title="No budgets for this month" hint="Create an overall budget, then add category budgets such as Food or Transport." action={<button className="btn-primary" onClick={() => setEdit({})}>Create budget</button>} /></div>}
      <div className="grid gap-4 md:grid-cols-2">
        {(data || []).map((b) => (
          <div key={b.id} className="card">
            <div className="mb-2 flex items-start justify-between">
              <div><p className="font-semibold">{b.category_name || 'Overall monthly budget'}</p><p className="text-xs text-slate-500">Alert at {b.alert_threshold}%</p></div>
              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${b.status === 'exceeded' ? 'bg-red-100 text-red-700' : b.status === 'warning' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>{b.status}</span>
            </div>
            <ProgressBar percent={b.percent_used} status={b.status} />
            <div className="mt-2 flex justify-between text-sm"><span>{money(b.spent, cur)} spent of {money(b.amount, cur)}</span><b>{b.percent_used}%</b></div>
            <p className={`text-xs ${b.remaining < 0 ? 'text-red-600' : 'text-slate-500'}`}>{b.remaining < 0 ? `Over by ${money(-b.remaining, cur)}` : `${money(b.remaining, cur)} remaining`}</p>
            <div className="mt-3 space-x-3 text-sm"><button className="text-brand-600" onClick={() => setEdit({ ...b, amount: String(b.amount) })}>Edit</button><button className="text-red-600" onClick={() => setDel(b)}>Delete</button></div>
          </div>
        ))}
      </div>
      {edit && <Modal title={edit.id ? 'Edit budget' : 'New budget'} onClose={() => setEdit(null)}><BudgetForm month={month} categories={cats.data || []} initial={edit.id ? edit : null} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); reload() }} /></Modal>}
      {del && <ConfirmDialog title="Delete budget?" message={`Remove the ${del.category_name || 'overall'} budget?`} busy={busy} onConfirm={remove} onCancel={() => setDel(null)} />}
    </>
  )
}
