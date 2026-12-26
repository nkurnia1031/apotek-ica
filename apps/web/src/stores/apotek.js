import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { createSeedState } from '@/data/seed'
import { formatRp, uid, nowHHMM, catLabel, ledgerLabel } from '@/utils/format'
import { INIT_SEED_REF_ID, LEDGER_TYPES, RECORD_STATUS, buildSaleLedgerEntries, getExpiryStatus } from '@/constants/domain'

const STORAGE_KEY = 'apotek_ica_vue3_v6'

function normalizeState(raw) {
  const base = createSeedState()
  const actors = (raw.actors || base.actors).map(a => ({ aktif: true, ...a }))
  const seedPhotoById = new Map(base.products.map(p => [p.id, p.foto || '']))
  const products = (raw.products || base.products).map(p => ({
    aktif: true,
    foto: p.foto !== undefined ? p.foto : (seedPhotoById.get(p.id) || ''),
    ...p
  }))
  const racikanTemplates = (raw.racikanTemplates || base.racikanTemplates).map(t => ({
    id: t.id,
    nama: t.nama,
    hargaDefault: Math.max(0, Number(t.hargaDefault) || 0),
    aktif: t.aktif !== false
  }))
  const rawReceipts = Array.isArray(raw.stockReceipts) ? raw.stockReceipts : base.stockReceipts
  const stockReceipts = rawReceipts.map(r => ({
    ...r,
    totalBeli: Number(r.totalBeli) || 0
  }))
  const sales = (raw.sales || base.sales).map(s => {
    const subtotalKotor = s.subtotalKotor ?? s.total
    const diskonNominal = s.diskonNominal ?? 0
    return {
      subtotalKotor,
      diskonTipe: s.diskonTipe || 'rp',
      diskonNilai: s.diskonNilai || 0,
      diskonNominal,
      ...s,
      metode: s.metode === 'transfer' ? 'transfer' : 'cash'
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

  // Global Kasir Cart state (persists across route navigation)
  const cart = ref([])
  const cartDrawerOpen = ref(false)
  const showCustomResepModal = ref(false)
  const paymentMethod = ref('cash')
  const diskonTipe = ref('rp')
  const diskonNilai = ref(0)
  const showDiskon = ref(false)
  const editSaleId = ref(null)

  const cartCount = computed(() => cart.value.reduce((s, it) => s + (Number(it.qty) || 0), 0))
  const cartSubtotal = computed(() => cart.value.reduce((s, it) => s + (Number(it.hargaSatuan) || 0) * (Number(it.qty) || 0), 0))
  const cartDiskonNominal = computed(() => {
    const v = Math.max(0, Number(diskonNilai.value) || 0)
    if (diskonTipe.value === 'pct') {
      return Math.min(cartSubtotal.value, Math.round(cartSubtotal.value * Math.min(100, v) / 100))
    }
    return Math.min(cartSubtotal.value, v)
  })
  const cartTotal = computed(() => Math.max(0, cartSubtotal.value - cartDiskonNominal.value))

  const cartStockWarnings = computed(() => {
    const need = {}
    for (const it of cart.value) {
      if (it.tipe === 'racikan') continue
      for (const c of (it.komponen || [])) need[c.productId] = (need[c.productId] || 0) + c.qty * it.qty
    }
    const returned = {}
    if (editSaleId.value) {
      const origSale = sales.value.find(s => s.id === editSaleId.value && s.status === RECORD_STATUS.ACTIVE)
      if (origSale) {
        for (const it of origSale.items) {
          if (it.tipe === 'racikan') continue
          for (const c of (it.komponen || [])) returned[c.productId] = (returned[c.productId] || 0) + c.qty * it.qty
        }
      }
    }
    return Object.entries(need)
      .filter(([pid, q]) => q > (getProductStock(pid) + (returned[pid] || 0)))
      .map(([pid, q]) => ({
        nama: products.value.find(x => x.id === pid)?.nama || pid,
        butuh: q,
        sisa: getProductStock(pid) + (returned[pid] || 0)
      }))
  })

  const cartExpiredWarnings = computed(() => {
    const list = []
    for (const it of cart.value) {
      if (it.tipe === 'racikan') continue
      for (const c of (it.komponen || [])) {
        if (!c.expiredDate) continue
        const st = getExpiryStatus(c.expiredDate, activeDate.value)
        if (st.status === 'expired') {
          list.push(`${c.namaProduk} (ED ${c.expiredDate})`)
        }
      }
    }
    return list
  })

  function openCartDrawer() { cartDrawerOpen.value = true }
  function closeCartDrawer() { cartDrawerOpen.value = false }
  function toggleCartDrawer() { cartDrawerOpen.value = !cartDrawerOpen.value }

  function getProductCartQty(productId) {
    return cart.value
      .filter(it => it.tipe === 'produk' && it.productId === productId)
      .reduce((s, it) => s + (Number(it.qty) || 0), 0)
  }

  function addToCartProduct(p) {
    if (!p) return
    const defaultEd = getDefaultFefoDate(p.id)
    const ex = cart.value.find(c => c.tipe === 'produk' && c.productId === p.id && (c.komponen[0]?.expiredDate || '') === (defaultEd || ''))
    if (ex) {
      ex.qty += 1
    } else {
      cart.value.push({
        key: uid('C'),
        tipe: 'produk',
        productId: p.id,
        nama: p.nama,
        foto: p.foto || '',
        sediaan: p.sediaan || 'STRIP',
        kode: p.kode || '',
        qty: 1,
        hargaSatuan: p.hargaJual,
        komponen: [{ productId: p.id, kodeProduk: p.kode, namaProduk: p.nama, qty: 1, expiredDate: defaultEd }]
      })
    }
    notify(`${p.nama} +1`)
  }

  function decrementCartProduct(productId) {
    const defaultEd = getDefaultFefoDate(productId) || ''
    let idx = cart.value.findIndex(
      c => c.tipe === 'produk' && c.productId === productId && (c.komponen[0]?.expiredDate || '') === defaultEd
    )
    if (idx === -1) {
      for (let i = cart.value.length - 1; i >= 0; i--) {
        if (cart.value[i].tipe === 'produk' && cart.value[i].productId === productId) {
          idx = i
          break
        }
      }
    }
    if (idx === -1) return
    cart.value[idx].qty -= 1
    if (cart.value[idx].qty <= 0) cart.value.splice(idx, 1)
  }

  function addToCartRacikanPreset(t) {
    if (!t) return
    const ex = cart.value.find(c => c.tipe === 'racikan' && c.racikanTemplateId === t.id && c.hargaSatuan === t.hargaDefault)
    if (ex) {
      ex.qty += 1
    } else {
      cart.value.push({
        key: uid('R'),
        tipe: 'racikan',
        racikanTemplateId: t.id,
        nama: t.nama,
        qty: 1,
        hargaSatuan: t.hargaDefault,
        komponen: []
      })
    }
    notify(`${t.nama} +1`)
  }

  function addToCartCustomResep({ nama, hargaSatuan, qty = 1, simpanPreset = true }) {
    const cleanNama = (nama || '').trim()
    const cleanPrice = Number(hargaSatuan)
    if (!cleanNama) {
      notify('Isi nama resep / racikan', 'error')
      return false
    }
    if (!cleanPrice || cleanPrice <= 0) {
      notify('Harga harus > 0', 'error')
      return false
    }
    let templateId
    if (simpanPreset) {
      const existing = racikanTemplates.value.find(t => t.aktif !== false && t.nama.toLowerCase() === cleanNama.toLowerCase())
      if (existing) {
        templateId = existing.id
      } else {
        const created = addRacikanTemplate({ nama: cleanNama, hargaDefault: cleanPrice })
        templateId = created?.id
      }
    }
    cart.value.push({
      key: uid('R'),
      tipe: 'racikan',
      racikanTemplateId: templateId,
      nama: cleanNama,
      qty: Math.max(1, Number(qty) || 1),
      hargaSatuan: cleanPrice,
      komponen: []
    })
    notify(`Resep ${cleanNama} masuk keranjang`)
    return true
  }

  function stepCartQty(idx, delta) {
    const item = cart.value[idx]
    if (!item) return
    item.qty = (Number(item.qty) || 0) + delta
    if (item.qty <= 0) cart.value.splice(idx, 1)
  }

  function setCartQty(idx, nextQty) {
    const item = cart.value[idx]
    if (!item) return
    const parsed = Math.floor(Number(nextQty))
    if (!Number.isFinite(parsed) || parsed <= 0) {
      cart.value.splice(idx, 1)
    } else {
      item.qty = parsed
    }
  }

  function setCartItemPrice(idx, nextPrice) {
    const item = cart.value[idx]
    if (!item || item.tipe !== 'racikan') return
    const parsed = Math.max(0, Math.floor(Number(nextPrice) || 0))
    item.hargaSatuan = parsed
  }

  function setCartItemBatch(idx, expiredDate) {
    const item = cart.value[idx]
    if (!item || !item.komponen || !item.komponen[0]) return
    item.komponen[0].expiredDate = expiredDate || ''
  }

  function removeCartItem(idx) {
    if (idx < 0 || idx >= cart.value.length) return
    cart.value.splice(idx, 1)
  }

  function clearCartDiskon() {
    diskonNilai.value = 0
    diskonTipe.value = 'rp'
    showDiskon.value = false
  }

  function resetCart() {
    cart.value = []
    editSaleId.value = null
    diskonTipe.value = 'rp'
    diskonNilai.value = 0
    showDiskon.value = false
    paymentMethod.value = 'cash'
  }

  function startEditSale(sale) {
    if (!sale) return
    editSaleId.value = sale.id
    cart.value = sale.items.map(it => {
      const prod = it.productId ? products.value.find(x => x.id === it.productId) : null
      return {
        key: uid('E'),
        tipe: it.tipe,
        productId: it.productId,
        racikanTemplateId: it.racikanTemplateId,
        nama: it.nama,
        foto: prod?.foto || '',
        sediaan: prod?.sediaan || 'STRIP',
        kode: prod?.kode || '',
        qty: it.qty,
        hargaSatuan: it.hargaSatuan,
        komponen: it.tipe === 'racikan' ? [] : (it.komponen || []).map(c => ({ ...c, expiredDate: c.expiredDate || '' }))
      }
    })
    paymentMethod.value = sale.metode === 'transfer' ? 'transfer' : 'cash'
    diskonTipe.value = sale.diskonTipe || 'rp'
    diskonNilai.value = sale.diskonNilai || 0
    showDiskon.value = (sale.diskonNilai || 0) > 0
    cartDrawerOpen.value = true
    notify(`Mode edit ${sale.id}. Nota lama otomatis di-reverse saat simpan.`)
  }

  function commitCartSale() {
    if (!cart.value.length) return null
    if (cartExpiredWarnings.value.length) {
      notify('Transaksi diblokir: ada batch produk yang sudah EXPIRED. Pilih batch ED lain dulu.', 'error')
      return null
    }
    if (editSaleId.value) {
      reverseSale(editSaleId.value, 'Diedit menjadi nota baru')
    }
    const saleId = createSale(cart.value, paymentMethod.value, {
      diskonTipe: diskonTipe.value,
      diskonNilai: diskonNilai.value
    })
    resetCart()
    cartDrawerOpen.value = false
    return saleId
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
    const totalDiskon = activeS.reduce((s, x) => s + (x.diskonNominal || 0), 0)
    const totalPemasukan = totalCash + totalTransfer
    const totalPengeluaran = expList
      .filter(e => e.status === RECORD_STATUS.ACTIVE)
      .reduce((s, x) => s + x.nominal, 0)

    return {
      totalCash,
      totalTransfer,
      totalDiskon,
      totalPemasukan,
      totalPengeluaran,
      sisa: totalPemasukan - totalPengeluaran,
      activeSalesCount: activeS.length
    }
  }

  const dailySummary = computed(() =>
    summarize(dailySales.value, dailyExpenses.value)
  )

  const auditLogs = computed(() => {
    const items = []
    for (const s of sales.value) {
      const discText = s.diskonNominal > 0 ? ` · Diskon ${formatRp(s.diskonNominal)}` : ''
      items.push({
        key: `s-${s.id}`,
        type: 'sale',
        tag: 'NOTA',
        cls: 'text-apotek',
        title: `${s.id} (${s.metode.toUpperCase()}) ${formatRp(s.total)}`,
        detail: `${s.items.map(i => `${i.nama} ×${i.qty}`).join(', ')}${discText}`,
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

    const saleRecord = {
      id: saleId,
      tanggal: dStr,
      waktu: nowHHMM(),
      metode: metode === 'transfer' ? 'transfer' : 'cash',
      subtotalKotor,
      diskonTipe,
      diskonNilai: rawDiskonNilai,
      diskonNominal,
      total,
      status: RECORD_STATUS.ACTIVE,
      items,
      dibuatOleh: currentActorId.value,
      dibuatPada: ts
    }
    sales.value.unshift(saleRecord)
    const ledgerEntries = buildSaleLedgerEntries(saleRecord, () => uid('LED'))
    stockLedger.value.push(...ledgerEntries)

    notify(ledgerEntries.length ? `Tersimpan ${saleId}. Stok terpotong.` : `Tersimpan ${saleId}.`)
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

    let reversedCount = 0
    stockLedger.value
      .filter(e => e.referensiTipe === 'sale' && e.referensiId === s.id)
      .forEach(orig => {
        if (!isEntryReversed(orig.id)) {
          reversedCount++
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

    notify(reversedCount ? `${s.id} dibatalkan. Stok kembali ke batch semula.` : `${s.id} dibatalkan.`)
  }

  // Penerimaan Barang Masuk (Nota Supplier)
  function receiveStock({ tanggal, noNota, supplier, catatan = '', items = [] }) {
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

    const receipt = {
      id: receiptId,
      tanggal: dStr,
      noNota: noNota.trim(),
      supplier: supplier.trim(),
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

  function reverseReceipt(receiptId, reason) {
    const r = stockReceipts.value.find(x => x.id === receiptId)
    if (!r || r.status === RECORD_STATUS.REVERSED) return
    const ts = new Date().toISOString()
    const actorId = currentActorId.value
    r.status = RECORD_STATUS.REVERSED
    r.reversedAt = ts
    r.reversedBy = actorId
    r.reversalReason = reason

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

  function addProduct({ kode, nama, sediaan, satuan, hargaJual, hargaBeli, stokAwal, stokMin, expiredDate = '', foto = '' }) {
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
      foto: (foto || '').trim(),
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

  function updateProduct(productId, { kode, nama, sediaan, satuan, hargaJual, stokMin, catatanHarga, foto }) {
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
    if (foto !== undefined) p.foto = (foto || '').trim()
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
    notify(`${p.nama} dihapus (soft delete, riwayat nota tetap aman).`)
  }

  function restoreProduct(productId) {
    const p = products.value.find(x => x.id === productId)
    if (!p) return
    p.aktif = true
    p.updatedAt = new Date().toISOString()
    p.updatedBy = currentActorId.value
    notify(`${p.nama} dipulihkan.`)
  }

  function addRacikanTemplate({ nama, hargaDefault }) {
    if (!nama.trim() || Number(hargaDefault) <= 0) return false
    const created = {
      id: 'rt' + Date.now().toString(36),
      nama: nama.trim(),
      hargaDefault: Math.max(0, Number(hargaDefault) || 0),
      aktif: true
    }
    racikanTemplates.value.push(created)
    notify(`Resep "${created.nama}" ditambah.`)
    return created
  }

  function updateRacikanTemplate(templateId, { nama, hargaDefault }) {
    const t = racikanTemplates.value.find(x => x.id === templateId)
    if (!t || !nama.trim() || Number(hargaDefault) <= 0) return false
    t.nama = nama.trim()
    t.hargaDefault = Math.max(0, Number(hargaDefault) || 0)
    notify(`Resep "${t.nama}" diperbarui.`)
    return true
  }

  function archiveRacikanTemplate(templateId) {
    const t = racikanTemplates.value.find(x => x.id === templateId)
    if (!t) return
    t.aktif = false
    notify(`Resep "${t.nama}" dihapus (soft delete).`)
  }

  function restoreRacikanTemplate(templateId) {
    const t = racikanTemplates.value.find(x => x.id === templateId)
    if (!t) return
    t.aktif = true
    notify(`Resep "${t.nama}" dipulihkan.`)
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
    notify(`Pengguna "${a.nama}" dihapus (soft delete).`)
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
    resetCart()
    cartDrawerOpen.value = false
    notify('Data demo direset.')
  }

  return {
    actors, activeActors, currentActorId, currentActor, getActorName,
    products, activeProducts, racikanTemplates, activeRacikanTemplates,
    stockLedger, stockReceipts, sortedReceipts, sales, expenses, priceHistory,
    activeDate, activeMonth, blockOnLowStock, toast, notify,
    cart, cartDrawerOpen, showCustomResepModal, paymentMethod, diskonTipe, diskonNilai, showDiskon, editSaleId,
    cartCount, cartSubtotal, cartDiskonNominal, cartTotal, cartStockWarnings, cartExpiredWarnings,
    openCartDrawer, closeCartDrawer, toggleCartDrawer,
    getProductCartQty, addToCartProduct, decrementCartProduct,
    addToCartRacikanPreset, addToCartCustomResep,
    stepCartQty, setCartQty, setCartItemPrice, setCartItemBatch, removeCartItem,
    clearCartDiskon, resetCart, startEditSale, commitCartSale,
    getProductStock, getProductBatches, getDefaultFefoDate, getNearestExpiry,
    getProductLedger, getProductPriceHistory, isEntryReversed,
    stockRows, lowStockCount, nearExpiryCount,
    dailySales, dailyExpenses, dailySummary, auditLogs, summarize,
    createSale, reverseSale, receiveStock, reverseReceipt,
    addStockMove, reverseLedgerEntry,
    updateProductPrice, addProduct, updateProduct, archiveProduct, restoreProduct,
    addRacikanTemplate, updateRacikanTemplate, archiveRacikanTemplate, restoreRacikanTemplate,
    addActor, updateActor, archiveActor, restoreActor,
    addExpense, reverseExpense, resetDemo
  }
})
