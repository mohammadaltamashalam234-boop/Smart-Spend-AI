import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api, qs } from '../api/client'
import { useAsync } from '../components/useAsync'
import { EmptyState, ErrorBox, PageHeader, Spinner } from '../components/ui'
import { useAuth } from '../store/auth'
import { toast } from '../store/toast'
import { money, today } from '../utils/format'

export default function Analytics() {
  const cur = useAuth((s) => s.user?.currency)
  const first = `${today().slice(0, 8)}01`
  const [range, setRange] = useState({ start_date: first, end_date: today() })
  const [kind, setKind] = useState('all')
  const [exporting, setExporting] = useState(false)
  const weekly = useAsync(() => api.get('/api/analytics/weekly?weeks=8'), [])
  const monthly = useAsync(() => api.get('/api/analytics/monthly?months=6'), [])
  const cats = useAsync(() => api.get(`/api/analytics/categories${qs(range)}`), [range])
  const bad = range.end_date < range.start_date

  const exportCsv = async () => {
    if (bad) return toast.error('End date must be after start date')
    setExporting(true)
    try { await api.download(`/api/reports/export.csv${qs({ ...range, kind })}`, `smartspend_${kind}_${range.start_date}_${range.end_date}.csv`); toast.success('Report downloaded') }
    catch (e) { toast.error(e.message) } finally { setExporting(false) }
  }

  return (
    <>
      <PageHeader title="Analytics & Reports" subtitle="Weekly and monthly trends, category insights and CSV export" />
      {(weekly.error || monthly.error) && <ErrorBox message={weekly.error || monthly.error} onRetry={() => { weekly.reload(); monthly.reload() }} />}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card"><h3 className="mb-3 font-semibold">Weekly spending (last 8 weeks)</h3>
          {weekly.loading ? <Spinner /> : (
            <ResponsiveContainer width="100%" height={250}><BarChart data={weekly.data}><CartesianGrid strokeDasharray="3 3" opacity={0.3} /><XAxis dataKey="label" fontSize={11} tickFormatter={(v) => v.slice(5)} /><YAxis fontSize={12} /><Tooltip formatter={(v) => money(v, cur)} /><Legend /><Bar dataKey="expenses" name="Expenses" fill="#6366f1" radius={[4, 4, 0, 0]} /><Bar dataKey="income" name="Income" fill="#10b981" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer>
          )}</div>
        <div className="card"><h3 className="mb-3 font-semibold">Monthly income vs expenses</h3>
          {monthly.loading ? <Spinner /> : (
            <ResponsiveContainer width="100%" height={250}><LineChart data={monthly.data}><CartesianGrid strokeDasharray="3 3" opacity={0.3} /><XAxis dataKey="label" fontSize={12} /><YAxis fontSize={12} /><Tooltip formatter={(v) => money(v, cur)} /><Legend /><Line type="monotone" dataKey="income" name="Income" stroke="#10b981" strokeWidth={2} /><Line type="monotone" dataKey="expenses" name="Expenses" stroke="#ef4444" strokeWidth={2} /><Line type="monotone" dataKey="savings" name="Savings" stroke="#6366f1" strokeWidth={2} strokeDasharray="4 3" /></LineChart></ResponsiveContainer>
          )}</div>
      </div>

      <div className="card mt-4">
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <h3 className="mr-auto font-semibold">Category-wise spending & report export</h3>
          <div><label className="label" htmlFor="rs">From</label><input id="rs" type="date" className="input" value={range.start_date} onChange={(e) => setRange({ ...range, start_date: e.target.value })} /></div>
          <div><label className="label" htmlFor="re">To</label><input id="re" type="date" className="input" value={range.end_date} onChange={(e) => setRange({ ...range, end_date: e.target.value })} /></div>
          <div><label className="label" htmlFor="rk">Export</label><select id="rk" className="input" value={kind} onChange={(e) => setKind(e.target.value)}><option value="all">Income + expenses</option><option value="expense">Expenses only</option><option value="income">Income only</option></select></div>
          <button className="btn-primary" disabled={exporting || bad} onClick={exportCsv}>{exporting ? 'Preparing...' : '⬇ Export CSV'}</button>
        </div>
        {bad && <p className="err mb-2">End date must be on or after start date.</p>}
        {cats.loading && <Spinner />}
        {cats.error && <ErrorBox message={cats.error} onRetry={cats.reload} />}
        {cats.data && cats.data.length === 0 && <EmptyState icon="📉" title="No spending in this period" hint="Pick another date range." />}
        {cats.data && cats.data.length > 0 && (
          <div className="grid gap-6 md:grid-cols-2">
            <ResponsiveContainer width="100%" height={250}><PieChart><Pie data={cats.data} dataKey="amount" nameKey="category" outerRadius={90}>{cats.data.map((c) => <Cell key={c.category} fill={c.color} />)}</Pie><Tooltip formatter={(v) => money(v, cur)} /></PieChart></ResponsiveContainer>
            <ul className="space-y-2 self-center">
              {cats.data.map((c) => (
                <li key={c.category} className="flex items-center justify-between text-sm"><span className="flex items-center gap-2"><span className="h-3 w-3 rounded-full" style={{ background: c.color }} />{c.category}</span><span><b>{money(c.amount, cur)}</b> <span className="text-slate-500">({c.percent}%)</span></span></li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </>
  )
}
