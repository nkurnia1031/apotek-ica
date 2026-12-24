import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { createSeedState } from '@/data/seed'
import { uid, nowHHMM, ledgerLabel } from '@/utils/format'

const STORAGE_KEY = 'apotek_ica_vue3_v1'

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
        stokAwal: ent.filter(e => e.tipe === 'stok_awal').reduce((s, e) => s + e.qtyDelta, 0),
        masuk: ent.filter(e => e.tipe !== 'stok_awal' && e.qtyDelta > 0).reduce((s, e) => s + e.qtyDelta, 0),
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
    const activeS = salesList.filter(s => s.status === 'active')
    const totalCash = activeS.filter(s => s.metode === 'cash').reduce((s, x) => s + x.total, 0)
    const totalTransfer = activeS.filter(s => s.metode === 'transfer').reduce((s, x) => s + x.total, 0)
    const totalPemasukan = totalCash + totalTransfer
    const totalPengeluaran = expList.filter(e => e.status === 'active').reduce((s, x) => s + x.nominal, 0)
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
    sales.value.unshift({
      id: saleId,
      tanggal: dStr,
      waktu: nowHHMM(),
      metode,
      total,
      status: 'active',
      items,
      dibuatOleh: currentActor.value.nama,
      dibuatPada: ts
    })

    for (const it of items) {
      for (const c of it.komponen) {
        stockLedger.value.push({
          id: uid('LED'),
          productId: c.productId,
          kodeProduk: c.kodeProduk,
          namaProduk: c.namaProduk,
          tipe: it.tipe === 'racikan' ? 'keluar_racikan' : 'keluar_produk',
          qtyDelta: -(c.qty * it.qty),
          referensiTipe: 'sale',
          referensiId: saleId,
          labelSumber: it.tipe === 'racikan' ? `Racikan: ${it.nama} (${saleId})` : `Jual: ${it.nama} (${saleId})`,
          dibuatOleh: currentActor.value.nama,
          dibuatPada: ts
        })
      }
    }

    notify(`Tersimpan ${saleId}. Stok terpotong.`)
    return saleId
  }

  function reverseSale(saleId, reason) {
    const s = sales.value.find(x => x.id === saleId)
    if (!s || s.status === 'reversed') return
    const ts = new Date().toISOString()
    const actor = currentActor.value.nama
    s.status = 'reversed'
    s.reversedAt = ts
    s.reversedBy = actor
    s.reversalReason = reason

    stockLedger.value
      .filter(e => e.referensiTipe === 'sale' && e.referensiId === s.id)
      .forEach(orig => {
        if (!isEntryReversed(orig.id)) {
          stockLedger.value.push({
            id: uid('REV'),
            productId: orig.productId,
            kodeProduk: orig.kodeProduk,
            namaProduk: orig.namaProduk,
            tipe: 'reversal_masuk',
            qtyDelta: Math.abs(orig.qtyDelta),
            referensiTipe: 'reversal',
            referensiId: s.id,
            labelSumber: `Reversal: ${orig.labelSumber}`,
            catatan: reason,
            dibuatOleh: actor,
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
      tipe: kind === 'masuk' ? 'masuk' : (isPlus ? 'opname_plus' : 'opname_minus'),
      qtyDelta: isPlus ? qty : -qty,
      referensiTipe: kind === 'masuk' ? 'restock' : 'opname',
      referensiId: uid(kind === 'masuk' ? 'RST' : 'OPN'),
      labelSumber: kind === 'masuk' ? 'Restock Masuk' : 'Koreksi Opname',
      catatan: catatan || undefined,
      dibuatOleh: currentActor.value.nama,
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
      tipe: orig.qtyDelta >= 0 ? 'reversal_keluar' : 'reversal_masuk',
      qtyDelta: -orig.qtyDelta,
      referensiTipe: 'reversal',
      referensiId: orig.id,
      labelSumber: `Reversal ${ledgerLabel(orig.tipe)}`,
      catatan: reason,
      dibuatOleh: currentActor.value.nama,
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
      diubahOleh: currentActor.value.nama,
      catatan: catatan || undefined
    })
    p.hargaJual = newPrice
    p.updatedAt = ts
    p.updatedBy = currentActor.value.nama
    notify(`Harga ${p.kode} diubah. Riwayat tercatat.`)
    return true
  }

  function addProduct({ kode, nama, sediaan, satuan, hargaJual, stokAwal }) {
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
      stokMin: 10,
      updatedAt: ts,
      updatedBy: currentActor.value.nama
    })
    if ((Number(stokAwal) || 0) > 0) {
      stockLedger.value.push({
        id: uid('LED'),
        productId: id,
        kodeProduk: cleanKode,
        namaProduk: cleanNama,
        tipe: 'stok_awal',
        qtyDelta: Number(stokAwal),
        referensiTipe: 'init',
        referensiId: 'NEW-ITEM',
        labelSumber: 'Stok Awal Barang Baru',
        dibuatOleh: currentActor.value.nama,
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
      status: 'active',
      dibuatOleh: currentActor.value.nama,
      dibuatPada: new Date().toISOString()
    })
    notify('Pengeluaran tercatat.')
  }

  function reverseExpense(expId, reason) {
    const e = expenses.value.find(x => x.id === expId)
    if (!e || e.status === 'reversed') return
    e.status = 'reversed'
    e.reversedAt = new Date().toISOString()
    e.reversedBy = currentActor.value.nama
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
    actors, currentActorId, currentActor,
    products, racikanTemplates, stockLedger, sales, expenses, priceHistory,
    activeDate, activeMonth, toast, notify,
    getProductStock, getProductLedger, getProductPriceHistory, isEntryReversed,
    stockRows, lowStockCount, dailySales, dailyExpenses, dailySummary, summarize,
    createSale, reverseSale, addStockMove, reverseLedgerEntry,
    updateProductPrice, addProduct, addExpense, reverseExpense, resetDemo
  }
})
