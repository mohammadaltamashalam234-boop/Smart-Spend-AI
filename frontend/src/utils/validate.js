export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v || '')

export function passwordError(pw) {
  if (!pw || pw.length < 8) return 'Password must be at least 8 characters'
  if (pw.length > 72) return 'Password must be at most 72 characters'
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return 'Use at least one letter and one digit'
  return ''
}

export function amountError(v) {
  const n = Number(v)
  if (v === '' || v === null || v === undefined || Number.isNaN(n)) return 'Enter an amount'
  if (n <= 0) return 'Amount must be greater than 0'
  if (!/^\d+(\.\d{1,2})?$/.test(String(v))) return 'Use at most 2 decimal places'
  return ''
}

export const required = (v, label = 'This field') => (String(v ?? '').trim() ? '' : `${label} is required`)
