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

export function catLabel(c) {
  return {
    belanja_sales: 'Belanja / Sales',
    operasional: 'Operasional',
    makan: 'Makan',
    modal_investor: 'Investor / Modal',
    lainnya: 'Lainnya'
  }[c] || c
}

export function ledgerLabel(t) {
  return {
    stok_awal: 'Stok Awal',
    masuk: 'Restock',
    keluar_produk: 'Jual Satuan',
    keluar_racikan: 'Racikan',
    opname_plus: 'Opname +',
    opname_minus: 'Opname -',
    reversal_masuk: 'Rev. Masuk',
    reversal_keluar: 'Rev. Keluar'
  }[t] || t
}

export function uid(prefix) {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`
}

export function nowHHMM() {
  return new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false }).replace('.', ':')
}
