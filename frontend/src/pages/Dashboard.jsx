import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api, qs } from '../api/client'
import { useAsync } from '../components/useAsync'
import { EmptyState, ErrorBox, PageHeader, ProgressBar, Spinner, StatCard } from '../components/ui'
import { currentMonthValue, fmtDate, money, parseMonth } from '../utils/format'

export default function Dashboard() {
  const [month, setMonth] = useState(currentMonthValue())
  const { data, loading, error, reload } = useAsync(() => api.get(`/api/analytics/dashboard${qs(parseMonth(month))}`), [month])
  const cur = data?.currency || 'INR'

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Your financial overview">
        <input aria-label="Month" type="month" className="input !w-auto" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
      </PageHeader>
      {loading && <Spinner />}
      {error && <ErrorBox message={error} onRetry={reload} />}
      {data && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Total income" value={money(data.summary.total_income, cur)} />
            <StatCard label="Total expenses" value={money(data.summary.total_expenses, cur)} tone="bad" />
            <StatCard label="Remaining balance" value={money(data.summary.remaining_balance, cur)} tone={data.summary.remaining_balance >= 0 ? 'good' : 'bad'} hint={`All-time balance ${money(data.all_time_balance, cur)}`} />
            <StatCard label="Monthly savings" value={money(data.summary.monthly_savings, cur)} hint={`Savings rate ${data.summary.savings_rate}%`} tone="good" />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="card">
              <h3 className="mb-3 font-semibold">Spending by category</h3>
              {data.category_breakdown.length === 0 ? <EmptyState icon="🥧" title="No expenses this month" hint="Add an expense to see your category split." action={<Link className="btn-primary" to="/expenses">Add expense</Link>} /> : (
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie data={data.category_breakdown} dataKey="amount" nameKey="category" innerRadius={55} outerRadius={90} paddingAngle={2}>
                      {data.category_breakdown.map((c) => <Cell key={c.category} fill={c.color} />)}
                    </Pie>
                    <Tooltip formatter={(v) => money(v, cur)} /><Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
            <div className="card">
              <h3 className="mb-3 font-semibold">Income vs expenses (6 months)</h3>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={data.monthly_trend}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} /><XAxis dataKey="label" fontSize={12} /><YAxis fontSize={12} />
                  <Tooltip formatter={(v) => money(v, cur)} /><Legend />
                  <Bar dataKey="income" name="Income" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expenses" name="Expenses" fill="#6366f1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="card">
              <div className="mb-3 flex items-center justify-between"><h3 className="font-semibold">Budget progress</h3><Link className="text-sm text-brand-600" to="/budgets">Manage</Link></div>
              {data.budgets.length === 0 ? <EmptyState icon="🎯" title="No budgets for this month" hint="Create a monthly or category budget to get spending alerts." action={<Link className="btn-primary" to="/budgets">Create budget</Link>} /> : (
                <ul className="space-y-4">
                  {data.budgets.map((b) => (
                    <li key={b.id}>
                      <div className="mb-1 flex justify-between text-sm"><span>{b.category_name || 'Overall budget'}</span><span className="text-slate-500">{money(b.spent, cur)} / {money(b.amount, cur)} ({b.percent_used}%)</span></div>
                      <ProgressBar percent={b.percent_used} status={b.status} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="card">
              <h3 className="mb-3 font-semibold">Recent transactions</h3>
              {data.recent_transactions.length === 0 ? <EmptyState title="No transactions yet" hint="Your latest income and expenses will show up here." /> : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-700">
                  {data.recent_transactions.map((t) => (
                    <li key={`${t.type}-${t.id}`} className="flex items-center justify-between py-2 text-sm">
                      <div><p className="font-medium">{t.title}</p><p className="text-xs text-slate-500">{t.category} · {fmtDate(t.date)}</p></div>
                      <span className={t.type === 'income' ? 'font-semibold text-emerald-600' : 'font-semibold text-red-600'}>{t.type === 'income' ? '+' : '-'}{money(t.amount, cur)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
