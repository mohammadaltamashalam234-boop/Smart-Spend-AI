import { useState } from 'react'
import { api, qs } from '../api/client'
import { useAsync } from '../components/useAsync'
import { ConfirmDialog, EmptyState, ErrorBox, Field, Modal, PageHeader, Pagination, Spinner, StatCard } from '../components/ui'
import { useAuth } from '../store/auth'
import { toast } from '../store/toast'
import { fmtDate, money, today } from '../utils/format'
import { amountError, required } from '../utils/validate'

const METHODS = ['', 'UPI', 'Card', 'Cash', 'Bank transfer', 'Wallet']

function ExpenseForm({ initial, categories, onSaved, onClose }) {
  const [f, setF] = useState(initial || { description: '', amount: '', date: today(), category_id: '', payment_method: '' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    const er = {}
    if (required(f.description)) er.description = 'Description is required'
    const ae = amountError(f.amount); if (ae) er.amount = ae
    if (!f.date) er.date = 'Date is required'
    setErrors(er)
    if (Object.keys(er).length) return
    setBusy(true)
    const body = { description: f.description.trim(), amount: f.amount, date: f.date, category_id: f.category_id ? Number(f.category_id) : null, payment_method: f.payment_method || null }
    try {
      if (initial?.id) await api.put(`/api/expenses/${initial.id}`, body); else await api.post('/api/expenses', body)
      toast.success(initial?.id ? 'Expense updated' : 'Expense added')
      onSaved()
    } catch (err) { toast.error(err.message) } finally { setBusy(false) }
  }
  return (
    <form onSubmit={submit} noValidate>
      <Field label="Description" htmlFor="description" error={errors.description}><input id="description" className="input" placeholder="Lunch, taxi, electricity..." value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Amount" htmlFor="amount" error={errors.amount}><input id="amount" className="input" inputMode="decimal" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></Field>
        <Field label="Date" htmlFor="date" error={errors.date}><input id="date" className="input" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
      </div>
      <Field label="Category" htmlFor="category"><select id="category" className="input" value={f.category_id ?? ''} onChange={(e) => setF({ ...f, category_id: e.target.value })}><option value="">Uncategorized</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
      <Field label="Payment method" htmlFor="pm"><select id="pm" className="input" value={f.payment_method || ''} onChange={(e) => setF({ ...f, payment_method: e.target.value })}>{METHODS.map((m) => <option key={m} value={m}>{m || 'Not specified'}</option>)}</select></Field>
      <div className="mt-4 flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" disabled={busy}>{busy ? 'Saving...' : 'Save'}</button></div>
    </form>
  )
}

export default function Expenses() {
  const cur = useAuth((s) => s.user?.currency)
  const [filters, setFilters] = useState({ search: '', category_id: '', start_date: '', end_date: '', sort: 'date_desc' })
  const [page, setPage] = useState(1)
  const [edit, setEdit] = useState(null)
  const [del, setDel] = useState(null)
  const [busy, setBusy] = useState(false)
  const cats = useAsync(() => api.get('/api/categories'), [])
  const { data, loading, error, reload } = useAsync(() => api.get(`/api/expenses${qs({ ...filters, page, page_size: 10 })}`), [filters, page])
  const setF = (k, v) => { setFilters({ ...filters, [k]: v }); setPage(1) }
  const categories = cats.data || []

  const remove = async () => {
    setBusy(true)
    try { await api.del(`/api/expenses/${del.id}`); toast.success('Expense deleted'); setDel(null); reload() } catch (e) { toast.error(e.message) } finally { setBusy(false) }
  }
  const filtered = filters.search || filters.category_id || filters.start_date || filters.end_date

  return (
    <>
      <PageHeader title="Expenses" subtitle="Track and categorise every purchase">
        <button className="btn-primary" onClick={() => setEdit({})}>+ Add expense</button>
      </PageHeader>
      <div className="card mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2"><label className="label" htmlFor="search">Search</label><input id="search" className="input" placeholder="Search description..." value={filters.search} onChange={(e) => setF('search', e.target.value)} /></div>
        <div><label className="label" htmlFor="fcat">Category</label><select id="fcat" className="input" value={filters.category_id} onChange={(e) => setF('category_id', e.target.value)}><option value="">All</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
        <div><label className="label" htmlFor="from">From</label><input id="from" type="date" className="input" value={filters.start_date} onChange={(e) => setF('start_date', e.target.value)} /></div>
        <div><label className="label" htmlFor="to">To</label><input id="to" type="date" className="input" value={filters.end_date} onChange={(e) => setF('end_date', e.target.value)} /></div>
        <div><label className="label" htmlFor="sort">Sort</label><select id="sort" className="input" value={filters.sort} onChange={(e) => setF('sort', e.target.value)}><option value="date_desc">Newest</option><option value="date_asc">Oldest</option><option value="amount_desc">Highest amount</option><option value="amount_asc">Lowest amount</option></select></div>
        <div className="flex items-end">{filtered && <button className="btn-ghost" onClick={() => { setFilters({ search: '', category_id: '', start_date: '', end_date: '', sort: 'date_desc' }); setPage(1) }}>Clear filters</button>}</div>
      </div>
      {data && <div className="mb-4"><StatCard label={filtered ? 'Total of filtered expenses' : 'Total expenses'} value={money(data.total_amount, cur)} tone="bad" hint={`${data.total} transaction${data.total === 1 ? '' : 's'}`} /></div>}
      <div className="card overflow-x-auto">
        {loading && <Spinner />}
        {error && <ErrorBox message={error} onRetry={reload} />}
        {data && data.items.length === 0 && <EmptyState icon="🧾" title={filtered ? 'No expenses match your filters' : 'No expenses yet'} hint={filtered ? 'Try clearing some filters.' : 'Add your first expense to start tracking.'} />}
        {data && data.items.length > 0 && (
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase text-slate-500"><tr><th className="py-2">Date</th><th>Description</th><th>Category</th><th>Method</th><th className="text-right">Amount</th><th /></tr></thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {data.items.map((r) => (
                <tr key={r.id}>
                  <td className="py-2.5 whitespace-nowrap">{fmtDate(r.date)}</td><td className="font-medium">{r.description}</td>
                  <td><span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs dark:bg-slate-700">{r.category_name || 'Uncategorized'}</span></td>
                  <td className="text-slate-500">{r.payment_method}</td>
                  <td className="text-right font-semibold text-red-600">{money(r.amount, cur)}</td>
                  <td className="space-x-2 whitespace-nowrap text-right"><button className="text-brand-600" onClick={() => setEdit(r)}>Edit</button><button className="text-red-600" onClick={() => setDel(r)}>Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {data && <Pagination page={data.page} pages={data.pages} onChange={setPage} />}
      </div>
      {edit && <Modal title={edit.id ? 'Edit expense' : 'Add expense'} onClose={() => setEdit(null)}><ExpenseForm categories={categories} initial={edit.id ? { ...edit, amount: String(edit.amount), category_id: edit.category_id ?? '' } : null} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); reload() }} /></Modal>}
      {del && <ConfirmDialog title="Delete expense?" message={`Remove "${del.description}" (${money(del.amount, cur)})? This cannot be undone.`} busy={busy} onConfirm={remove} onCancel={() => setDel(null)} />}
    </>
  )
}
