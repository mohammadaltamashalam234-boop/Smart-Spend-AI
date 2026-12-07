import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { EmptyState, ProgressBar, StatCard } from '../components/ui'
import { useAuth } from '../store/auth'

const jsonRes = (data, status = 200) => Promise.resolve({
  ok: status < 400, status, headers: { get: () => 'application/json' }, json: () => Promise.resolve(data),
})

const renderAt = (path) => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>)

beforeEach(() => { useAuth.setState({ token: null, user: null }); vi.restoreAllMocks() })

describe('routing & auth', () => {
  it('redirects anonymous users from a protected route to the login page', () => {
    renderAt('/expenses')
    expect(screen.getByRole('heading', { name: /sign in/i })).toBeInTheDocument()
  })

  it('shows inline validation errors and does not call the API on empty submit', async () => {
    const spy = vi.spyOn(globalThis, 'fetch')
    renderAt('/login')
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }))
    expect(screen.getByText(/valid email/i)).toBeInTheDocument()
    expect(screen.getByText(/password is required/i)).toBeInTheDocument()
    expect(spy).not.toHaveBeenCalled()
  })

  it('logs in successfully, stores the token and opens the dashboard', async () => {
    const user = { id: 1, full_name: 'Alice', email: 'a@x.com', currency: 'INR', theme: 'light' }
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      if (url.includes('/api/auth/login')) return jsonRes({ access_token: 'tok123', user })
      if (url.includes('/api/analytics/dashboard')) return jsonRes({ summary: { total_income: 1000, total_expenses: 400, remaining_balance: 600, monthly_savings: 600, savings_rate: 60 }, all_time_balance: 600, category_breakdown: [], monthly_trend: [], budgets: [], recent_transactions: [], currency: 'INR' })
      return jsonRes([])
    })
    renderAt('/login')
    await userEvent.type(screen.getByLabelText(/email/i), 'a@x.com')
    await userEvent.type(screen.getByLabelText(/password/i), 'Passw0rd123')
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }))
    await waitFor(() => expect(useAuth.getState().token).toBe('tok123'))
    expect(await screen.findByText(/total income/i)).toBeInTheDocument()
    expect(await screen.findByText(/no expenses this month/i)).toBeInTheDocument()
  })

  it('shows the server error for invalid credentials', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(() => jsonRes({ detail: 'Incorrect email or password' }, 401))
    renderAt('/login')
    await userEvent.type(screen.getByLabelText(/email/i), 'a@x.com')
    await userEvent.type(screen.getByLabelText(/password/i), 'wrongpass1')
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect email or password')
  })

  it('register form enforces password strength client-side', async () => {
    renderAt('/register')
    await userEvent.type(screen.getByLabelText(/full name/i), 'Bob')
    await userEvent.type(screen.getByLabelText(/email/i), 'bob@x.com')
    await userEvent.type(screen.getByLabelText(/password/i), 'weak')
    await userEvent.click(screen.getByRole('button', { name: /create account/i }))
    expect(screen.getByText(/at least 8 characters/i)).toBeInTheDocument()
  })
})

describe('expenses page', () => {
  const login = () => useAuth.setState({ token: 't', user: { id: 1, full_name: 'Alice', email: 'a@x.com', currency: 'INR', theme: 'light' } })

  it('renders fetched expenses and totals', async () => {
    login()
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      if (url.includes('/api/categories')) return jsonRes([{ id: 1, name: 'Food & Dining', kind: 'expense', color: '#f97316' }])
      if (url.includes('/api/notifications')) return jsonRes([])
      return jsonRes({ items: [{ id: 1, description: 'Swiggy dinner', amount: 450, date: '2026-12-01', category_id: 1, category_name: 'Food & Dining', payment_method: 'UPI' }], total: 1, page: 1, page_size: 10, pages: 1, total_amount: 450 })
    })
    renderAt('/expenses')
    expect(await screen.findByText('Swiggy dinner')).toBeInTheDocument()
    expect(screen.getAllByText('Food & Dining').length).toBeGreaterThan(0)
    expect(screen.getByText(/1 transaction/)).toBeInTheDocument()
  })

  it('shows an empty state when there are no expenses', async () => {
    login()
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      if (url.includes('/api/expenses')) return jsonRes({ items: [], total: 0, page: 1, page_size: 10, pages: 1, total_amount: 0 })
      return jsonRes([])
    })
    renderAt('/expenses')
    expect(await screen.findByText(/no expenses yet/i)).toBeInTheDocument()
  })

  it('validates the add-expense form before sending', async () => {
    login()
    const spy = vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      if (url.includes('/api/expenses')) return jsonRes({ items: [], total: 0, page: 1, page_size: 10, pages: 1, total_amount: 0 })
      return jsonRes([])
    })
    renderAt('/expenses')
    await userEvent.click(await screen.findByRole('button', { name: /add expense/i }))
    await userEvent.click(screen.getByRole('button', { name: /^save$/i }))
    expect(screen.getByText(/description is required/i)).toBeInTheDocument()
    expect(screen.getByText(/enter an amount/i)).toBeInTheDocument()
    expect(spy.mock.calls.some(([, o]) => o?.method === 'POST')).toBe(false)
  })
})

describe('shared UI components', () => {
  it('renders StatCard, EmptyState and ProgressBar', () => {
    render(<><StatCard label="Income" value="₹100" /><EmptyState title="Nothing here" /><ProgressBar percent={150} status="exceeded" /></>)
    expect(screen.getByText('Income')).toBeInTheDocument()
    expect(screen.getByText('Nothing here')).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '150')
  })
})
