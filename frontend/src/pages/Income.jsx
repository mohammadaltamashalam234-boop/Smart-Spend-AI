import { useState } from 'react'
import { api, qs } from '../api/client'
import { useAsync } from '../components/useAsync'
import { ConfirmDialog, EmptyState, ErrorBox, Field, Modal, PageHeader, Pagination, Spinner, StatCard } from '../components/ui'
import { useAuth } from '../store/auth'
import { toast } from '../store/toast'
import { fmtDate, money, today } from '../utils/format'
import { amountError, required } from '../utils/validate'

function IncomeForm({ initial, onSaved, onClose }) {
  const [f, setF] = useState(initial || { source: '', amount: '', date: today(), description: '' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    const er = {}
    if (required(f.source)) er.source = 'Source is required'
    const ae = amountError(f.amount); if (ae) er.amount = ae
    if (!f.date) er.date = 'Date is required'
    setErrors(er)
    if (Object.keys(er).length) return
    setBusy(true)
    const body = { source: f.source.trim(), amount: f.amount, date: f.date, description: f.description || null }
    try {
      if (initial?.id) await api.put(`/api/income/${initial.id}`, body); else await api.post('/api/income', body)
      toast.success(initial?.id ? 'Income updated' : 'Income added')
      onSaved()
    } catch (err) { toast.error(err.message) } finally { setBusy(false) }
  }
  return (
    <form onSubmit={submit} noValidate>
      <Field label="Source" htmlFor="source" error={errors.source}><input id="source" className="input" placeholder="Salary, Freelance..." value={f.source} onChange={(e) => setF({ ...f, source: e.target.value })} /></Field>
      <Field label="Amount" htmlFor="amount" error={errors.amount}><input id="amount" className="input" inputMode="decimal" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></Field>
      <Field label="Date" htmlFor="date" error={errors.date}><input id="date" className="input" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
      <Field label="Note (optional)" htmlFor="desc"><input id="desc" className="input" value={f.description || ''} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
      <div className="mt-4 flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" disabled={busy}>{busy ? 'Saving...' : 'Save'}</button></div>
    </form>
  )
}

export default function Income() {
  const cur = useAuth((s) => s.user?.currency)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [edit, setEdit] = useState(null)   // null | {} (new) | row
  const [del, setDel] = useState(null)
  const [busy, setBusy] = useState(false)
  const { data, loading, error, reload } = useAsync(() => api.get(`/api/income${qs({ page, page_size: 10, search })}`), [page, search])

  const remove = async () => {
    setBusy(true)
    try { await api.del(`/api/income/${del.id}`); toast.success('Income deleted'); setDel(null); reload() } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }

  return (
    <>
      <PageHeader title="Income" subtitle="Salary, freelance and other earnings">
        <button className="btn-primary" onClick={() => setEdit({})}>+ Add income</button>
      </PageHeader>
      <div className="mb-4 grid gap-4 sm:grid-cols-2">
        <StatCard label="Total (current filter)" value={money(data?.total_amount, cur)} tone="good" />
        <div className="card"><label className="label" htmlFor="q">Search</label><input id="q" className="input" placeholder="Search source or note..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} /></div>
      </div>
      <div className="card overflow-x-auto">
        {loading && <Spinner />}
        {error && <ErrorBox message={error} onRetry={reload} />}
        {data && data.items.length === 0 && <EmptyState icon="💰" title={search ? 'No matching income' : 'No income recorded yet'} hint="Add your salary or any other income to calculate savings." />}
        {data && data.items.length > 0 && (
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase text-slate-500"><tr><th className="py-2">Date</th><th>Source</th><th>Note</th><th className="text-right">Amount</th><th /></tr></thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {data.items.map((r) => (
                <tr key={r.id}>
                  <td className="py-2.5">{fmtDate(r.date)}</td><td className="font-medium">{r.source}</td><td className="text-slate-500">{r.description}</td>
                  <td className="text-right font-semibold text-emerald-600">{money(r.amount, cur)}</td>
                  <td className="space-x-2 text-right"><button className="text-brand-600" onClick={() => setEdit(r)}>Edit</button><button className="text-red-600" onClick={() => setDel(r)}>Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {data && <Pagination page={data.page} pages={data.pages} onChange={setPage} />}
      </div>
      {edit && <Modal title={edit.id ? 'Edit income' : 'Add income'} onClose={() => setEdit(null)}><IncomeForm initial={edit.id ? { ...edit, amount: String(edit.amount) } : null} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); reload() }} /></Modal>}
      {del && <ConfirmDialog title="Delete income?" message={`Remove "${del.source}" (${money(del.amount, cur)})? This cannot be undone.`} busy={busy} onConfirm={remove} onCancel={() => setDel(null)} />}
    </>
  )
}
