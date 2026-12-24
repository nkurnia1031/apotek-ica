import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { createSeedState } from '@/data/seed'
import { formatRp, uid, nowHHMM, catLabel, ledgerLabel } from '@/utils/format'
import { INIT_SEED_REF_ID, LEDGER_TYPES, RECORD_STATUS, buildSaleLedgerEntries } from '@/constants/domain'

const STORAGE_KEY = 'apotek_ica_vue3_v2'

function loadInitial() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {}
  return createSeedState()
}

export const useApotekStore = defineStore('apotek', () => {
  const init = loadInitial()
  const actors = ref(init.actors)
  const currentActorId = ref(init.currentActorId || 'ica')
  const products = ref(init.products)
  const racikanTemplates = ref(init.racikanTemplates)
  const stockLedger = ref(init.stockLedger)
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
    toastTimer = setTimeout(() => { toast.value.show = false }, 2400)
  }

  watch(
    [currentActorId, products, racikanTemplates, stockLedger, sales, expenses, priceHistory],
    () => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          actors: actors.value,
          currentActorId: currentActorId.value,
          products: products.value,
          racikanTemplates: racikanTemplates.value,
          stockLedger: stockLedger.value,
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

  const currentActor = computed(() =>
    actors.value.find(a => a.id === currentActorId.value) || actors.value[0]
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

  const stockRows = computed(() =>
    products.value.map(p => {
      const ent = stockLedger.value.filter(e => e.productId === p.id)
      return {
        product: p,
        stokAwal: ent.filter(e => e.tipe === LEDGER_TYPES.STOK_AWAL).reduce((s, e) => s + e.qtyDelta, 0),
        masuk: ent.filter(e => e.tipe !== LEDGER_TYPES.STOK_AWAL && e.qtyDelta > 0).reduce((s, e) => s + e.qtyDelta, 0),
        keluar: ent.filter(e => e.qtyDelta < 0).reduce((s, e) => s + Math.abs(e.qtyDelta), 0),
        stokAkhir: ent.reduce((s, e) => s + e.qtyDelta, 0)
      }
    })
  )

  const lowStockCount = computed(() =>
    stockRows.value.filter(r => r.stokAkhir <= r.product.stokMin).length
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

  function summarize(salesList, expList) {
    const activeS = salesList.filter(s => s.status === RECORD_STATUS.ACTIVE)
    const totalCash = activeS.filter(s => s.metode === 'cash').reduce((s, x) => s + x.total, 0)
    const totalTransfer = activeS.filter(s => s.metode === 'transfer').reduce((s, x) => s + x.total, 0)
    const totalPemasukan = totalCash + totalTransfer
    const totalPengeluaran = expList.filter(e => e.status === RECORD_STATUS.ACTIVE).reduce((s, x) => s + x.nominal, 0)
    return {
      totalCash,
      totalTransfer,
      totalPemasukan,
      totalPengeluaran,
      sisa: totalPemasukan - totalPengeluaran,
      activeSalesCount: activeS.length
    }
  }

  const dailySummary = computed(() => summarize(dailySales.value, dailyExpenses.value))

  const auditLogs = computed(() => {
    const items = []
    for (const s of sales.value) {
      items.push({
        key: `s-${s.id}`,
        type: 'sale',
        tag: 'NOTA',
        cls: 'text-apotek',
        title: `${s.id} (${s.metode.toUpperCase()}) ${formatRp(s.total)}`,
        detail: s.items.map(i => `${i.nama} ×${i.qty}`).join(', '),
        actorId: s.dibuatOleh,
        actor: getActorName(s.dibuatOleh),
        ts: s.dibuatPada,
        date: s.tanggal,
        route: '/kasir',
        routeLabel: 'Kasir'
      })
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
    for (const l of stockLedger.value) {
      if (l.tipe === LEDGER_TYPES.STOK_AWAL && l.referensiId === INIT_SEED_REF_ID) continue
      items.push({
        key: `l-${l.id}`,
        type: 'stock',
        tag: ledgerLabel(l.tipe).toUpperCase(),
        cls: l.qtyDelta >= 0 ? 'text-apotek' : 'text-racik',
        title: `${l.namaProduk} (${l.qtyDelta >= 0 ? '+' : ''}${l.qtyDelta})`,
        detail: `${l.labelSumber}${l.catatan ? ' · ' + l.catatan : ''}`,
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

  function createSale(cartItems, metode) {
    if (!cartItems.length) return null
    const dStr = activeDate.value
    const count = sales.value.filter(s => s.tanggal === dStr).length + 1
    const saleId = `TRX-${dStr.replace(/-/g, '')}-${String(count).padStart(3, '0')}`
    const ts = new Date().toISOString()

    const items = cartItems.map((it, idx) => ({
      id: `IT-${idx + 1}`,
      tipe: it.tipe,
      nama: it.nama,
      racikanTemplateId: it.racikanTemplateId,
      qty: it.qty,
      hargaSatuan: it.hargaSatuan,
      subtotal: it.hargaSatuan * it.qty,
      komponen: it.komponen.map(c => ({ ...c }))
    }))

    const total = items.reduce((s, it) => s + it.subtotal, 0)
    const saleRecord = {
      id: saleId,
      tanggal: dStr,
      waktu: nowHHMM(),
      metode,
      total,
      status: RECORD_STATUS.ACTIVE,
      items,
      dibuatOleh: currentActorId.value,
      dibuatPada: ts
    }
    sales.value.unshift(saleRecord)
    stockLedger.value.push(...buildSaleLedgerEntries(saleRecord, () => uid('LED')))

    notify(`Tersimpan ${saleId}. Stok terpotong.`)
    return saleId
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

    notify(`${s.id} dibatalkan. Stok kembali.`)
  }

  function addStockMove(productId, kind, qty, direction, catatan) {
    const p = products.value.find(x => x.id === productId)
    if (!p) return
    const isPlus = kind === 'masuk' || direction === 'plus'
    stockLedger.value.push({
      id: uid('LED'),
      productId: p.id,
      kodeProduk: p.kode,
      namaProduk: p.nama,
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

  function addProduct({ kode, nama, sediaan, satuan, hargaJual, hargaBeli, stokAwal }) {
    const id = 'p' + Date.now().toString(36)
    const ts = new Date().toISOString()
    const cleanKode = kode.trim().toUpperCase()
    const cleanNama = nama.trim().toUpperCase()
    products.value.push({
      id,
      kode: cleanKode,
      nama: cleanNama,
      sediaan,
      satuan,
      hargaJual: Number(hargaJual) || 0,
      hargaBeli: hargaBeli ? Number(hargaBeli) : undefined,
      stokMin: 10,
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
  }

  function addExpense({ tanggal, keterangan, nominal, kategori }) {
    const count = expenses.value.filter(e => e.tanggal === tanggal).length + 1
    expenses.value.unshift({
      id: `EXP-${tanggal.replace(/-/g, '')}-${String(count).padStart(3, '0')}`,
      tanggal,
      keterangan: keterangan.trim(),
      nominal: Number(nominal),
      kategori,
      status: RECORD_STATUS.ACTIVE,
      dibuatOleh: currentActorId.value,
      dibuatPada: new Date().toISOString()
    })
    notify('Pengeluaran tercatat.')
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
    const fresh = createSeedState()
    actors.value = fresh.actors
    currentActorId.value = fresh.currentActorId
    products.value = fresh.products
    racikanTemplates.value = fresh.racikanTemplates
    stockLedger.value = fresh.stockLedger
    sales.value = fresh.sales
    expenses.value = fresh.expenses
    priceHistory.value = fresh.priceHistory
    activeDate.value = '2026-12-22'
    notify('Data demo direset.')
  }

  return {
    actors, currentActorId, currentActor, getActorName,
    products, racikanTemplates, stockLedger, sales, expenses, priceHistory,
    activeDate, activeMonth, blockOnLowStock, toast, notify,
    getProductStock, getProductLedger, getProductPriceHistory, isEntryReversed,
    stockRows, lowStockCount, dailySales, dailyExpenses, dailySummary, auditLogs, summarize,
    createSale, reverseSale, addStockMove, reverseLedgerEntry,
    updateProductPrice, addProduct, addExpense, reverseExpense, resetDemo
  }
})
