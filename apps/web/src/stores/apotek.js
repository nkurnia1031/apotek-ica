import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { createSeedState } from '@/data/seed'
import { formatRp, uid, nowHHMM, catLabel, ledgerLabel } from '@/utils/format'
import { INIT_SEED_REF_ID, LEDGER_TYPES, RECORD_STATUS, buildSaleLedgerEntries, getExpiryStatus } from '@/constants/domain'

const STORAGE_KEY = 'apotek_ica_vue3_v4'

function normalizeState(raw) {
  const base = createSeedState()
  const actors = (raw.actors || base.actors).map(a => ({ aktif: true, ...a }))
  const products = (raw.products || base.products).map(p => ({ aktif: true, ...p }))
  const racikanTemplates = (raw.racikanTemplates || base.racikanTemplates).map(t => ({ aktif: true, ...t }))
  const rawReceipts = Array.isArray(raw.stockReceipts) ? raw.stockReceipts : base.stockReceipts
  const stockReceipts = rawReceipts.map(r => {
    const totalBeli = Number(r.totalBeli) || 0
    const isHutang = r.statusBayar === 'hutang' || r.statusBayar === 'belum_lunas' || r.statusBayar === 'cicil'
    const payments = Array.isArray(r.payments) ? r.payments : []
    const terbayar = isHutang
      ? payments.reduce((sum, p) => sum + (Number(p.nominal) || 0), 0)
      : totalBeli
    const statusBayar = !isHutang
      ? 'lunas'
      : terbayar >= totalBeli
        ? 'lunas'
        : terbayar > 0
          ? 'cicil'
          : 'hutang'
    return {
      payments,
      terbayar,
      statusBayar,
      ...r,
      payments,
      terbayar,
      statusBayar
    }
  })
  const sales = (raw.sales || base.sales).map(s => {
    const subtotalKotor = s.subtotalKotor ?? s.total
    const diskonNominal = s.diskonNominal ?? 0
    const isHutang = s.metode === 'hutang'
    const payments = Array.isArray(s.payments) ? s.payments : []
    const terbayar = isHutang
      ? payments.reduce((sum, p) => sum + (Number(p.nominal) || 0), 0)
      : s.total
    const statusBayar = !isHutang
      ? 'lunas'
      : terbayar >= s.total
        ? 'lunas'
        : terbayar > 0
          ? 'cicil'
          : 'belum_lunas'
    return {
      subtotalKotor,
      diskonTipe: s.diskonTipe || 'rp',
      diskonNilai: s.diskonNilai || 0,
      diskonNominal,
      pelangganNama: s.pelangganNama || '',
      jatuhTempo: s.jatuhTempo || '',
      payments,
      terbayar,
      statusBayar,
      ...s,
      terbayar,
      statusBayar
    }
  })

  return {
    actors,
    currentActorId: raw.currentActorId || base.currentActorId || 'ica',
    products,
    racikanTemplates,
    stockLedger: raw.stockLedger || base.stockLedger,
    stockReceipts,
    sales,
    expenses: raw.expenses || base.expenses,
    priceHistory: raw.priceHistory || base.priceHistory
  }
}

function loadInitial() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return normalizeState(JSON.parse(raw))
  } catch {}
  return normalizeState(createSeedState())
}

export const useApotekStore = defineStore('apotek', () => {
  const init = loadInitial()
  const actors = ref(init.actors)
  const currentActorId = ref(init.currentActorId)
  const products = ref(init.products)
  const racikanTemplates = ref(init.racikanTemplates)
  const stockLedger = ref(init.stockLedger)
  const stockReceipts = ref(init.stockReceipts)
  const sales = ref(init.sales)
  const expenses = ref(init.expenses)
  const priceHistory = ref(init.priceHistory)

  const activeDate = ref('2026-12-22')
  const activeMonth = ref('2026-12')
  const blockOnLowStock = ref(false)
  const toast = ref({ show: false, message: '', kind: 'info' })
  let toastTimer = null

  function notify(message, kind = 'info') {
    toast.value = { show: true, message, kind }
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => { toast.value.show = false }, 2600)
  }

  watch(
    [actors, currentActorId, products, racikanTemplates, stockLedger, stockReceipts, sales, expenses, priceHistory],
    () => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          actors: actors.value,
          currentActorId: currentActorId.value,
          products: products.value,
          racikanTemplates: racikanTemplates.value,
          stockLedger: stockLedger.value,
          stockReceipts: stockReceipts.value,
          sales: sales.value,
          expenses: expenses.value,
          priceHistory: priceHistory.value
        }))
      } catch {}
    },
    { deep: true }
  )

  watch(activeDate, (d) => {
    if (d && d.length >= 7) activeMonth.value = d.slice(0, 7)
  })

  const activeActors = computed(() => actors.value.filter(a => a.aktif !== false))
  const activeProducts = computed(() => products.value.filter(p => p.aktif !== false))
  const activeRacikanTemplates = computed(() => racikanTemplates.value.filter(t => t.aktif !== false))

  const currentActor = computed(() =>
    activeActors.value.find(a => a.id === currentActorId.value) || activeActors.value[0] || actors.value[0]
  )

  function getActorName(actorRef) {
    if (!actorRef) return '-'
    const found = actors.value.find(a => a.id === actorRef || a.nama === actorRef)
    return found ? found.nama : actorRef
  }

  function getProductStock(productId) {
    return stockLedger.value
      .filter(e => e.productId === productId)
      .reduce((sum, e) => sum + e.qtyDelta, 0)
  }

  // FEFO batch breakdown derived purely from append-only stockLedger
  function getProductBatches(productId) {
    const map = new Map()
    for (const e of stockLedger.value) {
      if (e.productId !== productId) continue
      const key = e.expiredDate || ''
      map.set(key, (map.get(key) || 0) + e.qtyDelta)
    }
    const list = []
    for (const [expiredDate, qty] of map.entries()) {
      if (qty === 0) continue
      const { status, daysLeft } = getExpiryStatus(expiredDate, activeDate.value)
      list.push({ expiredDate, qty, status, daysLeft })
    }
    return list.sort((a, b) => {
      if (!a.expiredDate && !b.expiredDate) return 0
      if (!a.expiredDate) return 1
      if (!b.expiredDate) return -1
      return a.expiredDate.localeCompare(b.expiredDate)
    })
  }

  function getDefaultFefoDate(productId) {
    const batches = getProductBatches(productId).filter(b => b.qty > 0)
    const nonExpired = batches.find(b => b.expiredDate && b.status !== 'expired')
    if (nonExpired) return nonExpired.expiredDate
    const anyDated = batches.find(b => b.expiredDate)
    return anyDated ? anyDated.expiredDate : ''
  }

  function getNearestExpiry(productId) {
    const batches = getProductBatches(productId).filter(b => b.qty > 0 && b.expiredDate)
    return batches.length ? batches[0] : null
  }

  function getProductLedger(productId) {
    return stockLedger.value
      .filter(e => e.productId === productId)
      .slice()
      .sort((a, b) => new Date(b.dibuatPada) - new Date(a.dibuatPada))
  }

  function getProductPriceHistory(productId) {
    return priceHistory.value
      .filter(p => p.productId === productId)
      .slice()
      .sort((a, b) => new Date(b.diubahPada) - new Date(a.diubahPada))
  }

  function isEntryReversed(entryId) {
    return stockLedger.value.some(e => e.reversesEntryId === entryId)
  }

  function getRemainingDebt(sale) {
    if (!sale || sale.status !== RECORD_STATUS.ACTIVE || sale.metode !== 'hutang') return 0
    return Math.max(0, (sale.total || 0) - (sale.terbayar || 0))
  }

  function getRemainingSupplierDebt(receipt) {
    if (!receipt || receipt.status !== RECORD_STATUS.ACTIVE || receipt.statusBayar === 'lunas') return 0
    return Math.max(0, (receipt.totalBeli || 0) - (receipt.terbayar || 0))
  }

  const stockRows = computed(() =>
    products.value.map(p => {
      const ent = stockLedger.value.filter(e => e.productId === p.id)
      const nearestExpiry = getNearestExpiry(p.id)
      return {
        product: p,
        stokAwal: ent.filter(e => e.tipe === LEDGER_TYPES.STOK_AWAL).reduce((s, e) => s + e.qtyDelta, 0),
        masuk: ent.filter(e => e.tipe !== LEDGER_TYPES.STOK_AWAL && e.qtyDelta > 0).reduce((s, e) => s + e.qtyDelta, 0),
        keluar: ent.filter(e => e.qtyDelta < 0).reduce((s, e) => s + Math.abs(e.qtyDelta), 0),
        stokAkhir: ent.reduce((s, e) => s + e.qtyDelta, 0),
        nearestExpiry
      }
    })
  )

  const lowStockCount = computed(() =>
    stockRows.value.filter(r => r.product.aktif !== false && r.stokAkhir <= r.product.stokMin).length
  )

  const nearExpiryCount = computed(() =>
    stockRows.value.filter(r =>
      r.product.aktif !== false &&
      r.nearestExpiry &&
      (r.nearestExpiry.status === 'near' || r.nearestExpiry.status === 'expired')
    ).length
  )

  const sortedReceipts = computed(() =>
    stockReceipts.value
      .slice()
      .sort((a, b) => new Date(b.dibuatPada) - new Date(a.dibuatPada))
  )

  const unpaidSales = computed(() =>
    sales.value
      .filter(s => s.status === RECORD_STATUS.ACTIVE && s.metode === 'hutang' && getRemainingDebt(s) > 0)
      .slice()
      .sort((a, b) => new Date(b.dibuatPada) - new Date(a.dibuatPada))
  )

  const totalUnpaidAll = computed(() =>
    unpaidSales.value.reduce((sum, s) => sum + getRemainingDebt(s), 0)
  )

  const unpaidReceipts = computed(() =>
    stockReceipts.value
      .filter(r => r.status === RECORD_STATUS.ACTIVE && getRemainingSupplierDebt(r) > 0)
      .slice()
      .sort((a, b) => new Date(b.dibuatPada) - new Date(a.dibuatPada))
  )

  const totalUnpaidReceiptsAll = computed(() =>
    unpaidReceipts.value.reduce((sum, r) => sum + getRemainingSupplierDebt(r), 0)
  )

  const dailySales = computed(() =>
    sales.value
      .filter(s => s.tanggal === activeDate.value)
      .slice()
      .sort((a, b) => new Date(b.dibuatPada) - new Date(a.dibuatPada))
  )

  const dailyExpenses = computed(() =>
    expenses.value
      .filter(e => e.tanggal === activeDate.value)
      .slice()
      .sort((a, b) => new Date(b.dibuatPada) - new Date(a.dibuatPada))
  )

  function summarize(salesList, expList, periodFilter = null) {
    const activeS = salesList.filter(s => s.status === RECORD_STATUS.ACTIVE)
    let totalCash = activeS.filter(s => s.metode === 'cash').reduce((s, x) => s + x.total, 0)
    let totalTransfer = activeS.filter(s => s.metode === 'transfer').reduce((s, x) => s + x.total, 0)

    const debtSource = periodFilter
      ? sales.value.filter(s => s.status === RECORD_STATUS.ACTIVE && s.metode === 'hutang')
      : activeS.filter(s => s.metode === 'hutang')

    for (const s of debtSource) {
      for (const pay of (s.payments || [])) {
        if (periodFilter && !periodFilter(pay.tanggal)) continue
        if (pay.metode === 'cash') totalCash += pay.nominal
        else if (pay.metode === 'transfer') totalTransfer += pay.nominal
      }
    }

    const totalDiskon = activeS.reduce((s, x) => s + (x.diskonNominal || 0), 0)
    const totalPiutang = activeS
      .filter(s => s.metode === 'hutang')
      .reduce((s, x) => s + getRemainingDebt(x), 0)

    const totalPemasukan = totalCash + totalTransfer
    const totalPengeluaran = expList
      .filter(e => e.status === RECORD_STATUS.ACTIVE)
      .reduce((s, x) => s + x.nominal, 0)

    return {
      totalCash,
      totalTransfer,
      totalDiskon,
      totalPiutang,
      totalPemasukan,
      totalPengeluaran,
      sisa: totalPemasukan - totalPengeluaran,
      activeSalesCount: activeS.length
    }
  }

  const dailySummary = computed(() =>
    summarize(dailySales.value, dailyExpenses.value, (d) => d === activeDate.value)
  )

  const auditLogs = computed(() => {
    const items = []
    for (const s of sales.value) {
      const discText = s.diskonNominal > 0 ? ` · Diskon ${formatRp(s.diskonNominal)}` : ''
      const custText = s.metode === 'hutang' && s.pelangganNama ? ` · ${s.pelangganNama}` : ''
      items.push({
        key: `s-${s.id}`,
        type: 'sale',
        tag: s.metode === 'hutang' ? 'PIUTANG' : 'NOTA',
        cls: s.metode === 'hutang' ? 'text-warn' : 'text-apotek',
        title: `${s.id} (${s.metode.toUpperCase()}) ${formatRp(s.total)}${custText}`,
        detail: `${s.items.map(i => `${i.nama} ×${i.qty}`).join(', ')}${discText}`,
        actorId: s.dibuatOleh,
        actor: getActorName(s.dibuatOleh),
        ts: s.dibuatPada,
        date: s.tanggal,
        route: '/kasir',
        routeLabel: 'Kasir'
      })
      for (const pay of (s.payments || [])) {
        const isRev = s.status === RECORD_STATUS.REVERSED
        items.push({
          key: `pay-${pay.id}`,
          type: 'sale',
          tag: isRev ? 'BAYAR (BATAL)' : 'BAYAR HUTANG',
          cls: isRev ? 'text-muted' : 'text-apotek',
          title: `Bayar ${s.id} (${s.pelangganNama || 'Pelanggan'}) ${formatRp(pay.nominal)}`,
          detail: `${pay.metode.toUpperCase()}${pay.catatan ? ' · ' + pay.catatan : ''}${isRev ? ' · Nota induk dibatalkan' : ''}`,
          actorId: pay.dibuatOleh,
          actor: getActorName(pay.dibuatOleh),
          ts: pay.dibuatPada,
          date: pay.tanggal,
          route: '/laporan',
          routeLabel: 'Rekap'
        })
      }
      if (s.status === RECORD_STATUS.REVERSED) {
        items.push({
          key: `sr-${s.id}`,
          type: 'sale',
          tag: 'REV NOTA',
          cls: 'text-danger',
          title: `Batal ${s.id}`,
          detail: s.reversalReason,
          actorId: s.reversedBy,
          actor: getActorName(s.reversedBy),
          ts: s.reversedAt,
          date: (s.reversedAt || '').slice(0, 10) || s.tanggal,
          route: '/kasir',
          routeLabel: 'Kasir'
        })
      }
    }
    for (const r of stockReceipts.value) {
      items.push({
        key: `rcv-${r.id}`,
        type: 'stock',
        tag: 'NOTA SUPPLIER',
        cls: 'text-apotek',
        title: `${r.noNota} · ${r.supplier} (${r.items.length} item)`,
        detail: `${r.items.map(i => `${i.namaProduk} +${i.qty}${i.expiredDate ? ' ED ' + i.expiredDate : ''}`).join(', ')}`,
        actorId: r.dibuatOleh,
        actor: getActorName(r.dibuatOleh),
        ts: r.dibuatPada,
        date: r.tanggal,
        route: '/stok?tab=masuk',
        routeLabel: 'Barang Masuk'
      })
      for (const pay of (r.payments || [])) {
        const isRev = r.status === RECORD_STATUS.REVERSED
        items.push({
          key: `rcvp-${pay.id}`,
          type: 'stock',
          tag: isRev ? 'BAYAR SUPPLIER (BATAL)' : 'BAYAR SUPPLIER',
          cls: isRev ? 'text-muted' : 'text-warn',
          title: `Bayar ${r.noNota} (${r.supplier}) ${formatRp(pay.nominal)}`,
          detail: `${pay.catatan || 'Pembayaran hutang supplier'}${isRev ? ' · Nota induk dibatalkan' : ''}`,
          actorId: pay.dibuatOleh,
          actor: getActorName(pay.dibuatOleh),
          ts: pay.dibuatPada,
          date: pay.tanggal,
          route: '/stok?tab=masuk',
          routeLabel: 'Barang Masuk'
        })
      }
      if (r.status === RECORD_STATUS.REVERSED) {
        items.push({
          key: `rcvr-${r.id}`,
          type: 'stock',
          tag: 'REV SUPPLIER',
          cls: 'text-danger',
          title: `Batal Nota ${r.noNota} (${r.supplier})`,
          detail: r.reversalReason,
          actorId: r.reversedBy,
          actor: getActorName(r.reversedBy),
          ts: r.reversedAt,
          date: (r.reversedAt || '').slice(0, 10) || r.tanggal,
          route: '/stok?tab=masuk',
          routeLabel: 'Barang Masuk'
        })
      }
    }
    for (const l of stockLedger.value) {
      if (l.tipe === LEDGER_TYPES.STOK_AWAL && l.referensiId === INIT_SEED_REF_ID) continue
      const edText = l.expiredDate ? ` · ED ${l.expiredDate}` : ''
      items.push({
        key: `l-${l.id}`,
        type: 'stock',
        tag: ledgerLabel(l.tipe).toUpperCase(),
        cls: l.qtyDelta >= 0 ? 'text-apotek' : 'text-racik',
        title: `${l.namaProduk} (${l.qtyDelta >= 0 ? '+' : ''}${l.qtyDelta})`,
        detail: `${l.labelSumber}${edText}${l.catatan ? ' · ' + l.catatan : ''}`,
        actorId: l.dibuatOleh,
        actor: getActorName(l.dibuatOleh),
        ts: l.dibuatPada,
        date: (l.dibuatPada || '').slice(0, 10),
        route: '/stok',
        routeLabel: 'Stok'
      })
    }
    for (const p of priceHistory.value) {
      items.push({
        key: `p-${p.id}`,
        type: 'price',
        tag: 'HARGA',
        cls: 'text-transfer',
        title: `${p.namaProduk}: ${formatRp(p.hargaLama)} → ${formatRp(p.hargaBaru)}`,
        detail: p.catatan || 'Update harga jual',
        actorId: p.diubahOleh,
        actor: getActorName(p.diubahOleh),
        ts: p.diubahPada,
        date: (p.diubahPada || '').slice(0, 10),
        route: '/stok',
        routeLabel: 'Stok'
      })
    }
    for (const e of expenses.value) {
      items.push({
        key: `e-${e.id}`,
        type: 'expense',
        tag: 'KELUAR',
        cls: 'text-warn',
        title: `${e.keterangan} ${formatRp(e.nominal)}`,
        detail: catLabel(e.kategori),
        actorId: e.dibuatOleh,
        actor: getActorName(e.dibuatOleh),
        ts: e.dibuatPada,
        date: e.tanggal,
        route: '/pengeluaran',
        routeLabel: 'Keluar'
      })
      if (e.status === RECORD_STATUS.REVERSED) {
        items.push({
          key: `er-${e.id}`,
          type: 'expense',
          tag: 'REV KELUAR',
          cls: 'text-danger',
          title: `Batal ${e.keterangan}`,
          detail: e.reversalReason,
          actorId: e.reversedBy,
          actor: getActorName(e.reversedBy),
          ts: e.reversedAt,
          date: (e.reversedAt || '').slice(0, 10) || e.tanggal,
          route: '/pengeluaran',
          routeLabel: 'Keluar'
        })
      }
    }
    return items.sort((a, b) => new Date(b.ts) - new Date(a.ts))
  })

  function createSale(cartItems, metode, options = {}) {
    if (!cartItems.length) return null
    const dStr = options.tanggal || activeDate.value
    const count = sales.value.filter(s => s.tanggal === dStr).length + 1
    const saleId = `TRX-${dStr.replace(/-/g, '')}-${String(count).padStart(3, '0')}`
    const ts = new Date().toISOString()

    const items = cartItems.map((it, idx) => ({
      id: `IT-${idx + 1}`,
      tipe: it.tipe,
      nama: it.nama,
      productId: it.productId,
      racikanTemplateId: it.racikanTemplateId,
      qty: it.qty,
      hargaSatuan: it.hargaSatuan,
      subtotal: it.hargaSatuan * it.qty,
      komponen: it.komponen.map(c => ({
        ...c,
        expiredDate: c.expiredDate || getDefaultFefoDate(c.productId) || ''
      }))
    }))

    const subtotalKotor = items.reduce((s, it) => s + it.subtotal, 0)
    const diskonTipe = options.diskonTipe === 'pct' ? 'pct' : 'rp'
    const rawDiskonNilai = Math.max(0, Number(options.diskonNilai) || 0)
    const diskonNominal = diskonTipe === 'pct'
      ? Math.min(subtotalKotor, Math.round(subtotalKotor * Math.min(100, rawDiskonNilai) / 100))
      : Math.min(subtotalKotor, rawDiskonNilai)
    const total = Math.max(0, subtotalKotor - diskonNominal)

    const isHutang = metode === 'hutang'
    const payments = []
    let terbayar = total
    let statusBayar = 'lunas'

    if (isHutang) {
      const dp = Math.min(total, Math.max(0, Number(options.dpNominal) || 0))
      if (dp > 0) {
        payments.push({
          id: uid('PAY'),
          tanggal: dStr,
          metode: options.dpMetode === 'transfer' ? 'transfer' : 'cash',
          nominal: dp,
          catatan: 'DP / Bayar Awal',
          dibuatOleh: currentActorId.value,
          dibuatPada: ts
        })
      }
      terbayar = dp
      statusBayar = dp >= total ? 'lunas' : dp > 0 ? 'cicil' : 'belum_lunas'
    }

    const saleRecord = {
      id: saleId,
      tanggal: dStr,
      waktu: nowHHMM(),
      metode,
      subtotalKotor,
      diskonTipe,
      diskonNilai: rawDiskonNilai,
      diskonNominal,
      total,
      pelangganNama: isHutang ? (options.pelangganNama || '').trim() : '',
      jatuhTempo: isHutang ? (options.jatuhTempo || '') : '',
      payments,
      terbayar,
      statusBayar,
      status: RECORD_STATUS.ACTIVE,
      items,
      dibuatOleh: currentActorId.value,
      dibuatPada: ts
    }
    sales.value.unshift(saleRecord)
    stockLedger.value.push(...buildSaleLedgerEntries(saleRecord, () => uid('LED')))

    notify(isHutang ? `Piutang ${saleId} tercatat. Stok terpotong.` : `Tersimpan ${saleId}. Stok terpotong.`)
    return saleId
  }

  function payDebt(saleId, { nominal, metode = 'cash', tanggal, catatan = '' }) {
    const s = sales.value.find(x => x.id === saleId)
    if (!s || s.status !== RECORD_STATUS.ACTIVE || s.metode !== 'hutang') return false
    const sisa = getRemainingDebt(s)
    const amount = Math.min(sisa, Math.max(0, Number(nominal) || 0))
    if (amount <= 0) return false
    if (!Array.isArray(s.payments)) s.payments = []
    s.payments.push({
      id: uid('PAY'),
      tanggal: tanggal || activeDate.value,
      metode: metode === 'transfer' ? 'transfer' : 'cash',
      nominal: amount,
      catatan: catatan.trim() || (amount >= sisa ? 'Pelunasan' : 'Cicilan'),
      dibuatOleh: currentActorId.value,
      dibuatPada: new Date().toISOString()
    })
    s.terbayar = s.payments.reduce((sum, p) => sum + p.nominal, 0)
    s.statusBayar = s.terbayar >= s.total ? 'lunas' : 'cicil'
    notify(s.statusBayar === 'lunas' ? `${s.id} LUNAS (${formatRp(amount)}).` : `Cicilan ${formatRp(amount)} dicatat.`)
    return true
  }

  function reverseSale(saleId, reason) {
    const s = sales.value.find(x => x.id === saleId)
    if (!s || s.status === RECORD_STATUS.REVERSED) return
    const ts = new Date().toISOString()
    const actorId = currentActorId.value
    const reversalRefId = uid('REVS')
    s.status = RECORD_STATUS.REVERSED
    s.reversedAt = ts
    s.reversedBy = actorId
    s.reversalReason = reason
    s.reversalRefId = reversalRefId

    stockLedger.value
      .filter(e => e.referensiTipe === 'sale' && e.referensiId === s.id)
      .forEach(orig => {
        if (!isEntryReversed(orig.id)) {
          stockLedger.value.push({
            id: uid('REV'),
            productId: orig.productId,
            kodeProduk: orig.kodeProduk,
            namaProduk: orig.namaProduk,
            expiredDate: orig.expiredDate || '',
            tipe: orig.tipe === LEDGER_TYPES.KELUAR_RACIKAN ? LEDGER_TYPES.REVERSAL_RACIKAN : LEDGER_TYPES.REVERSAL_PRODUK,
            qtyDelta: Math.abs(orig.qtyDelta),
            referensiTipe: 'reversal',
            referensiId: s.id,
            labelSumber: `Reversal: ${orig.labelSumber}`,
            catatan: reason,
            dibuatOleh: actorId,
            dibuatPada: ts,
            reversesEntryId: orig.id
          })
        }
      })

    notify(`${s.id} dibatalkan. Stok kembali ke batch semula.`)
  }

  // Penerimaan Barang Masuk (Nota Supplier)
  function receiveStock({ tanggal, noNota, supplier, statusBayar = 'lunas', catatan = '', items = [] }) {
    const valid = items
      .filter(it => it.productId && Number(it.qty) >= 1)
      .map(it => {
        const p = products.value.find(x => x.id === it.productId)
        if (!p) return null
        return {
          productId: p.id,
          kodeProduk: p.kode,
          namaProduk: p.nama,
          qty: Number(it.qty),
          expiredDate: (it.expiredDate || '').trim(),
          hargaBeli: Number(it.hargaBeli) > 0 ? Number(it.hargaBeli) : (p.hargaBeli || 0)
        }
      })
      .filter(Boolean)
    if (!noNota.trim() || !supplier.trim() || !valid.length) return null

    const dStr = tanggal || activeDate.value
    const count = stockReceipts.value.filter(r => r.tanggal === dStr).length + 1
    const receiptId = `RCV-${dStr.replace(/-/g, '')}-${String(count).padStart(3, '0')}`
    const ts = new Date().toISOString()
    const totalBeli = valid.reduce((sum, it) => sum + (it.hargaBeli * it.qty), 0)

    const isHutang = statusBayar === 'hutang'
    const receipt = {
      id: receiptId,
      tanggal: dStr,
      noNota: noNota.trim(),
      supplier: supplier.trim(),
      statusBayar: isHutang ? 'hutang' : 'lunas',
      payments: [],
      terbayar: isHutang ? 0 : totalBeli,
      catatan: catatan.trim(),
      totalBeli,
      status: RECORD_STATUS.ACTIVE,
      items: valid,
      dibuatOleh: currentActorId.value,
      dibuatPada: ts
    }

    stockReceipts.value.unshift(receipt)

    for (const it of valid) {
      const p = products.value.find(x => x.id === it.productId)
      if (p && it.hargaBeli > 0) p.hargaBeli = it.hargaBeli
      stockLedger.value.push({
        id: uid('LED'),
        productId: it.productId,
        kodeProduk: it.kodeProduk,
        namaProduk: it.namaProduk,
        expiredDate: it.expiredDate,
        tipe: LEDGER_TYPES.MASUK,
        qtyDelta: it.qty,
        referensiTipe: 'receipt',
        referensiId: receiptId,
        labelSumber: `Nota ${receipt.noNota} (${receipt.supplier})`,
        catatan: receipt.catatan || undefined,
        dibuatOleh: currentActorId.value,
        dibuatPada: ts
      })
    }

    notify(`Barang masuk ${receipt.noNota} tersimpan (${valid.length} item).`)
    return receiptId
  }

  function paySupplierDebt(receiptId, { nominal, tanggal, catatan = '' }) {
    const r = stockReceipts.value.find(x => x.id === receiptId)
    if (!r || r.status !== RECORD_STATUS.ACTIVE || r.statusBayar === 'lunas') return false
    const sisa = getRemainingSupplierDebt(r)
    const amount = Math.min(sisa, Math.max(0, Number(nominal) || 0))
    if (amount <= 0) return false
    const payDate = tanggal || activeDate.value
    const labelKet = catatan.trim() || (amount >= sisa ? 'Pelunasan' : 'Cicilan')
    const expId = addExpense({
      tanggal: payDate,
      keterangan: `Bayar Supplier ${r.supplier} (${r.noNota}) · ${labelKet}`,
      nominal: amount,
      kategori: 'belanja_sales'
    }, { silent: true })
    if (!Array.isArray(r.payments)) r.payments = []
    r.payments.push({
      id: uid('SPAY'),
      tanggal: payDate,
      nominal: amount,
      catatan: labelKet,
      expenseId: expId,
      dibuatOleh: currentActorId.value,
      dibuatPada: new Date().toISOString()
    })
    r.terbayar = r.payments.reduce((sum, p) => sum + p.nominal, 0)
    r.statusBayar = r.terbayar >= r.totalBeli ? 'lunas' : 'cicil'
    notify(
      r.statusBayar === 'lunas'
        ? `Nota ${r.noNota} LUNAS (${formatRp(amount)}). Pengeluaran tercatat.`
        : `Cicilan ${r.noNota} ${formatRp(amount)} dicatat ke Pengeluaran.`
    )
    return true
  }

  function reverseReceipt(receiptId, reason) {
    const r = stockReceipts.value.find(x => x.id === receiptId)
    if (!r || r.status === RECORD_STATUS.REVERSED) return
    const ts = new Date().toISOString()
    const actorId = currentActorId.value
    r.status = RECORD_STATUS.REVERSED
    r.reversedAt = ts
    r.reversedBy = actorId
    r.reversalReason = reason

    for (const pay of (r.payments || [])) {
      if (pay.expenseId) {
        reverseExpense(pay.expenseId, `Nota supplier ${r.noNota} dibatalkan: ${reason}`)
      }
    }

    stockLedger.value
      .filter(e => e.referensiTipe === 'receipt' && e.referensiId === r.id)
      .forEach(orig => {
        if (!isEntryReversed(orig.id)) {
          stockLedger.value.push({
            id: uid('REV'),
            productId: orig.productId,
            kodeProduk: orig.kodeProduk,
            namaProduk: orig.namaProduk,
            expiredDate: orig.expiredDate || '',
            tipe: LEDGER_TYPES.REVERSAL_KELUAR,
            qtyDelta: -Math.abs(orig.qtyDelta),
            referensiTipe: 'reversal',
            referensiId: r.id,
            labelSumber: `Reversal: ${orig.labelSumber}`,
            catatan: reason,
            dibuatOleh: actorId,
            dibuatPada: ts,
            reversesEntryId: orig.id
          })
        }
      })

    notify(`Nota supplier ${r.noNota} dibatalkan (reverse).`)
  }

  function addStockMove(productId, kind, qty, direction, catatan, expiredDate = '') {
    const p = products.value.find(x => x.id === productId)
    if (!p) return
    const isPlus = kind === 'masuk' || direction === 'plus'
    stockLedger.value.push({
      id: uid('LED'),
      productId: p.id,
      kodeProduk: p.kode,
      namaProduk: p.nama,
      expiredDate: (expiredDate || '').trim(),
      tipe: kind === 'masuk' ? LEDGER_TYPES.MASUK : (isPlus ? LEDGER_TYPES.OPNAME_PLUS : LEDGER_TYPES.OPNAME_MINUS),
      qtyDelta: isPlus ? qty : -qty,
      referensiTipe: kind === 'masuk' ? 'restock' : 'opname',
      referensiId: uid(kind === 'masuk' ? 'RST' : 'OPN'),
      labelSumber: kind === 'masuk' ? 'Restock Masuk' : 'Koreksi Opname',
      catatan: catatan || undefined,
      dibuatOleh: currentActorId.value,
      dibuatPada: new Date().toISOString()
    })
    notify(`Stok ${p.kode} diperbarui.`)
  }

  function reverseLedgerEntry(entryId, reason) {
    const orig = stockLedger.value.find(x => x.id === entryId)
    if (!orig || isEntryReversed(entryId)) return
    stockLedger.value.push({
      id: uid('REV'),
      productId: orig.productId,
      kodeProduk: orig.kodeProduk,
      namaProduk: orig.namaProduk,
      expiredDate: orig.expiredDate || '',
      tipe: orig.qtyDelta >= 0 ? LEDGER_TYPES.REVERSAL_KELUAR : LEDGER_TYPES.REVERSAL_MASUK,
      qtyDelta: -orig.qtyDelta,
      referensiTipe: 'reversal',
      referensiId: orig.id,
      labelSumber: `Reversal ${ledgerLabel(orig.tipe)}`,
      catatan: reason,
      dibuatOleh: currentActorId.value,
      dibuatPada: new Date().toISOString(),
      reversesEntryId: orig.id
    })
    notify('Mutasi stok di-reverse.')
  }

  function updateProductPrice(productId, newPrice, catatan) {
    const p = products.value.find(x => x.id === productId)
    if (!p || newPrice <= 0 || newPrice === p.hargaJual) return false
    const ts = new Date().toISOString()
    priceHistory.value.unshift({
      id: uid('PRH'),
      productId: p.id,
      kodeProduk: p.kode,
      namaProduk: p.nama,
      hargaLama: p.hargaJual,
      hargaBaru: newPrice,
      diubahPada: ts,
      diubahOleh: currentActorId.value,
      catatan: catatan || undefined
    })
    p.hargaJual = newPrice
    p.updatedAt = ts
    p.updatedBy = currentActorId.value
    notify(`Harga ${p.kode} diubah. Riwayat tercatat.`)
    return true
  }

  function addProduct({ kode, nama, sediaan, satuan, hargaJual, hargaBeli, stokAwal, stokMin, expiredDate = '' }) {
    const cleanKode = kode.trim().toUpperCase()
    const cleanNama = nama.trim().toUpperCase()
    if (products.value.some(x => x.kode.toUpperCase() === cleanKode)) {
      notify(`Kode barang ${cleanKode} sudah terdaftar.`, 'error')
      return false
    }
    const id = 'p' + Date.now().toString(36)
    const ts = new Date().toISOString()
    products.value.push({
      id,
      kode: cleanKode,
      nama: cleanNama,
      sediaan,
      satuan,
      hargaJual: Number(hargaJual) || 0,
      hargaBeli: hargaBeli ? Number(hargaBeli) : undefined,
      stokMin: Number(stokMin) >= 0 ? Number(stokMin) : 10,
      aktif: true,
      updatedAt: ts,
      updatedBy: currentActorId.value
    })
    if ((Number(stokAwal) || 0) > 0) {
      stockLedger.value.push({
        id: uid('LED'),
        productId: id,
        kodeProduk: cleanKode,
        namaProduk: cleanNama,
        expiredDate: (expiredDate || '').trim(),
        tipe: LEDGER_TYPES.STOK_AWAL,
        qtyDelta: Number(stokAwal),
        referensiTipe: 'init',
        referensiId: 'NEW-ITEM',
        labelSumber: 'Stok Awal Barang Baru',
        dibuatOleh: currentActorId.value,
        dibuatPada: ts
      })
    }
    notify(`${cleanNama} ditambah.`)
    return true
  }

  function updateProduct(productId, { kode, nama, sediaan, satuan, hargaJual, stokMin, catatanHarga }) {
    const p = products.value.find(x => x.id === productId)
    if (!p) return false
    const cleanKode = kode.trim().toUpperCase()
    const cleanNama = nama.trim().toUpperCase()
    if (products.value.some(x => x.id !== productId && x.kode.toUpperCase() === cleanKode)) {
      notify(`Kode barang ${cleanKode} sudah dipakai obat lain.`, 'error')
      return false
    }
    const ts = new Date().toISOString()
    const nextPrice = Number(hargaJual)
    if (nextPrice > 0 && nextPrice !== p.hargaJual) {
      priceHistory.value.unshift({
        id: uid('PRH'),
        productId: p.id,
        kodeProduk: cleanKode,
        namaProduk: cleanNama,
        hargaLama: p.hargaJual,
        hargaBaru: nextPrice,
        diubahPada: ts,
        diubahOleh: currentActorId.value,
        catatan: catatanHarga?.trim() || 'Edit master produk'
      })
      p.hargaJual = nextPrice
    }
    p.kode = cleanKode
    p.nama = cleanNama
    p.sediaan = sediaan
    p.satuan = satuan
    p.stokMin = Math.max(0, Number(stokMin) || 0)
    p.updatedAt = ts
    p.updatedBy = currentActorId.value
    notify(`Obat ${p.kode} diperbarui.`)
    return true
  }

  function archiveProduct(productId) {
    const p = products.value.find(x => x.id === productId)
    if (!p) return
    p.aktif = false
    p.updatedAt = new Date().toISOString()
    p.updatedBy = currentActorId.value
    notify(`${p.nama} diarsipkan (riwayat nota aman).`)
  }

  function restoreProduct(productId) {
    const p = products.value.find(x => x.id === productId)
    if (!p) return
    p.aktif = true
    p.updatedAt = new Date().toISOString()
    p.updatedBy = currentActorId.value
    notify(`${p.nama} dipulihkan.`)
  }

  function mergeKomponen(komponen) {
    const map = new Map()
    for (const k of (komponen || [])) {
      if (!k.productId || Number(k.qty) < 1) continue
      map.set(k.productId, (map.get(k.productId) || 0) + Number(k.qty))
    }
    return Array.from(map.entries()).map(([productId, qty]) => ({ productId, qty }))
  }

  function addRacikanTemplate({ nama, hargaDefault, komponen }) {
    const cleanKomp = mergeKomponen(komponen)
    if (!nama.trim() || !cleanKomp.length) return false
    racikanTemplates.value.push({
      id: 'rt' + Date.now().toString(36),
      nama: nama.trim(),
      hargaDefault: Math.max(0, Number(hargaDefault) || 0),
      komponen: cleanKomp,
      aktif: true
    })
    notify(`Preset "${nama.trim()}" ditambah.`)
    return true
  }

  function updateRacikanTemplate(templateId, { nama, hargaDefault, komponen }) {
    const t = racikanTemplates.value.find(x => x.id === templateId)
    const cleanKomp = mergeKomponen(komponen)
    if (!t || !nama.trim() || !cleanKomp.length) return false
    t.nama = nama.trim()
    t.hargaDefault = Math.max(0, Number(hargaDefault) || 0)
    t.komponen = cleanKomp
    notify(`Preset "${t.nama}" diperbarui.`)
    return true
  }

  function archiveRacikanTemplate(templateId) {
    const t = racikanTemplates.value.find(x => x.id === templateId)
    if (!t) return
    t.aktif = false
    notify(`Preset "${t.nama}" diarsipkan.`)
  }

  function restoreRacikanTemplate(templateId) {
    const t = racikanTemplates.value.find(x => x.id === templateId)
    if (!t) return
    t.aktif = true
    notify(`Preset "${t.nama}" dipulihkan.`)
  }

  function addActor({ nama, peran }) {
    if (!nama.trim()) return false
    actors.value.push({
      id: 'usr_' + Date.now().toString(36),
      nama: nama.trim(),
      peran: peran === 'owner' ? 'owner' : 'kasir',
      aktif: true
    })
    notify(`Pengguna "${nama.trim()}" ditambah.`)
    return true
  }

  function updateActor(actorId, { nama, peran }) {
    const a = actors.value.find(x => x.id === actorId)
    if (!a || !nama.trim()) return false
    a.nama = nama.trim()
    a.peran = peran === 'owner' ? 'owner' : 'kasir'
    notify(`Pengguna "${a.nama}" diperbarui.`)
    return true
  }

  function archiveActor(actorId) {
    const activeCount = activeActors.value.length
    if (activeCount <= 1) return notify('Minimal 1 pengguna aktif', 'error')
    const a = actors.value.find(x => x.id === actorId)
    if (!a) return
    a.aktif = false
    if (currentActorId.value === actorId) {
      currentActorId.value = activeActors.value[0]?.id || actors.value[0].id
    }
    notify(`Pengguna "${a.nama}" diarsipkan.`)
  }

  function restoreActor(actorId) {
    const a = actors.value.find(x => x.id === actorId)
    if (!a) return
    a.aktif = true
    notify(`Pengguna "${a.nama}" dipulihkan.`)
  }

  function addExpense({ tanggal, keterangan, nominal, kategori }, { silent = false } = {}) {
    const count = expenses.value.filter(e => e.tanggal === tanggal).length + 1
    const expId = `EXP-${tanggal.replace(/-/g, '')}-${String(count).padStart(3, '0')}`
    expenses.value.unshift({
      id: expId,
      tanggal,
      keterangan: keterangan.trim(),
      nominal: Number(nominal),
      kategori,
      status: RECORD_STATUS.ACTIVE,
      dibuatOleh: currentActorId.value,
      dibuatPada: new Date().toISOString()
    })
    if (!silent) notify('Pengeluaran tercatat.')
    return expId
  }

  function reverseExpense(expId, reason) {
    const e = expenses.value.find(x => x.id === expId)
    if (!e || e.status === RECORD_STATUS.REVERSED) return
    e.status = RECORD_STATUS.REVERSED
    e.reversedAt = new Date().toISOString()
    e.reversedBy = currentActorId.value
    e.reversalReason = reason
    notify('Pengeluaran dibatalkan.')
  }

  function resetDemo() {
    const fresh = normalizeState(createSeedState())
    actors.value = fresh.actors
    currentActorId.value = fresh.currentActorId
    products.value = fresh.products
    racikanTemplates.value = fresh.racikanTemplates
    stockLedger.value = fresh.stockLedger
    stockReceipts.value = fresh.stockReceipts
    sales.value = fresh.sales
    expenses.value = fresh.expenses
    priceHistory.value = fresh.priceHistory
    activeDate.value = '2026-12-22'
    notify('Data demo direset.')
  }

  return {
    actors, activeActors, currentActorId, currentActor, getActorName,
    products, activeProducts, racikanTemplates, activeRacikanTemplates,
    stockLedger, stockReceipts, sortedReceipts, sales, expenses, priceHistory,
    activeDate, activeMonth, blockOnLowStock, toast, notify,
    getProductStock, getProductBatches, getDefaultFefoDate, getNearestExpiry,
    getProductLedger, getProductPriceHistory, isEntryReversed, getRemainingDebt, getRemainingSupplierDebt,
    stockRows, lowStockCount, nearExpiryCount, unpaidSales, totalUnpaidAll, unpaidReceipts, totalUnpaidReceiptsAll,
    dailySales, dailyExpenses, dailySummary, auditLogs, summarize,
    createSale, payDebt, reverseSale, receiveStock, paySupplierDebt, reverseReceipt,
    addStockMove, reverseLedgerEntry,
    updateProductPrice, addProduct, updateProduct, archiveProduct, restoreProduct,
    addRacikanTemplate, updateRacikanTemplate, archiveRacikanTemplate, restoreRacikanTemplate,
    addActor, updateActor, archiveActor, restoreActor,
    addExpense, reverseExpense, resetDemo
  }
})
