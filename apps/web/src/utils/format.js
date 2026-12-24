export function formatRp(n) {
  const val = Number(n) || 0
  return (val < 0 ? '-' : '') + 'Rp ' + Math.abs(val).toLocaleString('id-ID')
}

export function formatDateLong(dateStr) {
  if (!dateStr) return '-'
  const d = new Date(dateStr + 'T12:00:00')
  if (Number.isNaN(d.getTime())) return dateStr
  return d.toLocaleDateString('id-ID', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })
}

export function formatDateTime(iso) {
  if (!iso) return '-'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}

import { EXPENSE_CATEGORIES, LEDGER_TYPES } from '@/constants/domain'

const CATEGORY_MAP = Object.fromEntries(EXPENSE_CATEGORIES.map((c) => [c.value, c.label]))

export function catLabel(c) {
  return CATEGORY_MAP[c] || c
}

export function ledgerLabel(t) {
  return {
    [LEDGER_TYPES.STOK_AWAL]: 'Stok Awal',
    [LEDGER_TYPES.MASUK]: 'Restock',
    [LEDGER_TYPES.KELUAR_PRODUK]: 'Jual Satuan',
    [LEDGER_TYPES.KELUAR_RACIKAN]: 'Racikan',
    [LEDGER_TYPES.OPNAME_PLUS]: 'Opname +',
    [LEDGER_TYPES.OPNAME_MINUS]: 'Opname -',
    [LEDGER_TYPES.REVERSAL_PRODUK]: 'Rev. Produk',
    [LEDGER_TYPES.REVERSAL_RACIKAN]: 'Rev. Racikan',
    [LEDGER_TYPES.REVERSAL_MASUK]: 'Rev. Masuk',
    [LEDGER_TYPES.REVERSAL_KELUAR]: 'Rev. Keluar'
  }[t] || t
}

export function uid(prefix) {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`
}

export function nowHHMM() {
  return new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false }).replace('.', ':')
}
