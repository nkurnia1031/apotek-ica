export const INIT_SEED_REF_ID = 'INIT-2026-12'

export const RECORD_STATUS = {
  ACTIVE: 'active',
  REVERSED: 'reversed'
}

export const LEDGER_TYPES = {
  STOK_AWAL: 'stok_awal',
  MASUK: 'masuk',
  KELUAR_PRODUK: 'keluar_produk',
  KELUAR_RACIKAN: 'keluar_racikan',
  OPNAME_PLUS: 'opname_plus',
  OPNAME_MINUS: 'opname_minus',
  REVERSAL_PRODUK: 'reversal_produk',
  REVERSAL_RACIKAN: 'reversal_racikan',
  REVERSAL_MASUK: 'reversal_masuk',
  REVERSAL_KELUAR: 'reversal_keluar'
}

export const EXPENSE_CATEGORIES = [
  { value: 'belanja_sales', label: 'Belanja / Sales' },
  { value: 'operasional', label: 'Operasional' },
  { value: 'makan', label: 'Makan' },
  { value: 'modal_investor', label: 'Investor / Modal' },
  { value: 'lainnya', label: 'Lainnya' }
]

export function getExpiryStatus(expiredDate, refDate = '2026-12-22') {
  if (!expiredDate) return { status: 'none', daysLeft: null }
  const expMs = Date.parse(`${expiredDate}T00:00:00Z`)
  const refMs = Date.parse(`${refDate}T00:00:00Z`)
  if (Number.isNaN(expMs) || Number.isNaN(refMs)) return { status: 'none', daysLeft: null }
  const daysLeft = Math.round((expMs - refMs) / 86400000)
  if (daysLeft <= 0) return { status: 'expired', daysLeft }
  if (daysLeft <= 90) return { status: 'near', daysLeft }
  return { status: 'ok', daysLeft }
}

export function buildSaleLedgerEntries(sale, makeId) {
  const entries = []
  for (const item of sale.items) {
    const isRacikan = item.tipe === 'racikan'
    for (const comp of item.komponen) {
      entries.push({
        id: makeId(),
        productId: comp.productId,
        kodeProduk: comp.kodeProduk,
        namaProduk: comp.namaProduk,
        expiredDate: comp.expiredDate || '',
        tipe: isRacikan ? LEDGER_TYPES.KELUAR_RACIKAN : LEDGER_TYPES.KELUAR_PRODUK,
        qtyDelta: -(comp.qty * item.qty),
        referensiTipe: 'sale',
        referensiId: sale.id,
        labelSumber: isRacikan
          ? `Racikan: ${item.nama} (${sale.id})`
          : `Jual: ${item.nama} (${sale.id})`,
        dibuatOleh: sale.dibuatOleh,
        dibuatPada: sale.dibuatPada
      })
    }
  }
  return entries
}
