import { describe, expect, it } from 'vitest'
import { amountError, isEmail, passwordError, required } from '../utils/validate'
import { fmtDate, money, parseMonth } from '../utils/format'

describe('validation helpers', () => {
  it('validates emails', () => {
    expect(isEmail('a@b.co')).toBe(true)
    expect(isEmail('nope')).toBe(false)
  })
  it('enforces password strength', () => {
    expect(passwordError('short1')).toMatch(/8 characters/)
    expect(passwordError('onlyletters')).toMatch(/letter and one digit/)
    expect(passwordError('Passw0rd123')).toBe('')
  })
  it('validates amounts', () => {
    expect(amountError('')).toMatch(/Enter/)
    expect(amountError('-5')).toMatch(/greater than 0/)
    expect(amountError('10.123')).toMatch(/2 decimal/)
    expect(amountError('250.50')).toBe('')
  })
  it('required trims whitespace', () => {
    expect(required('   ', 'Name')).toBe('Name is required')
    expect(required('x')).toBe('')
  })
})

describe('format helpers', () => {
  it('formats money in the user currency', () => {
    expect(money(1234.5, 'USD')).toContain('1,234.50')
    expect(money(null, 'INR')).toContain('0.00')
  })
  it('parses month input', () => {
    expect(parseMonth('2026-12')).toEqual({ year: 2026, month: 12 })
  })
  it('formats dates', () => {
    expect(fmtDate('2026-12-05')).toBe('05 Dec 2026')
  })
})
