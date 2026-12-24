export function createSeedState() {
  const baseTime = '2026-12-22T09:00:00+07:00'
  const actors = [
    { id: 'ica', nama: 'Ica', peran: 'kasir' },
    { id: 'owner', nama: 'Owner / Abi', peran: 'owner' }
  ]

  // 10 SKU dari KATALOG STOK.xlsx (A0001-A0010) + item populer 22 Des 2026
  const products = [
    { id: 'p1', kode: 'A0001', nama: 'AMLODIPINE 5MG', sediaan: 'STRIP', satuan: 'BOX', hargaJual: 8000, stokMin: 15, updatedAt: baseTime, updatedBy: 'Ica' },
    { id: 'p2', kode: 'A0002', nama: 'AMLODIPINE 10MG HJ', sediaan: 'STRIP', satuan: 'BOX', hargaJual: 8000, stokMin: 15, updatedAt: baseTime, updatedBy: 'Ica' },
    { id: 'p3', kode: 'A0003', nama: 'ALLOFAR 100MG', sediaan: 'STRIP', satuan: 'BOX', hargaJual: 10000, stokMin: 10, updatedAt: baseTime, updatedBy: 'Ica' },
    { id: 'p4', kode: 'A0004', nama: 'ALLOFAR 300MG', sediaan: 'STRIP', satuan: 'BOX', hargaJual: 15000, stokMin: 10, updatedAt: baseTime, updatedBy: 'Ica' },
    { id: 'p5', kode: 'A0005', nama: 'BIDAKTAM', sediaan: 'STRIP', satuan: 'BOX', hargaJual: 12000, stokMin: 10, updatedAt: baseTime, updatedBy: 'Ica' },
    { id: 'p6', kode: 'A0006', nama: 'CETIRIZINE HJ', sediaan: 'STRIP', satuan: 'BOX', hargaJual: 10000, stokMin: 15, updatedAt: baseTime, updatedBy: 'Ica' },
    { id: 'p7', kode: 'A0007', nama: 'DEXANTA', sediaan: 'STRIP', satuan: 'BOX', hargaJual: 10000, stokMin: 10, updatedAt: baseTime, updatedBy: 'Ica' },
    { id: 'p8', kode: 'A0008', nama: 'WIROS', sediaan: 'STRIP', satuan: 'BOX', hargaJual: 12000, stokMin: 10, updatedAt: baseTime, updatedBy: 'Ica' },
    { id: 'p9', kode: 'A0009', nama: 'GRATHEOS', sediaan: 'STRIP', satuan: 'BOX', hargaJual: 15000, stokMin: 15, updatedAt: baseTime, updatedBy: 'Ica' },
    { id: 'p10', kode: 'A0010', nama: 'DEXTEEM PLUS', sediaan: 'STRIP', satuan: 'BOX', hargaJual: 5000, stokMin: 15, updatedAt: baseTime, updatedBy: 'Ica' },
    { id: 'p11', kode: 'A0011', nama: 'KETOCONAZOLE CREAM', sediaan: 'CREAM', satuan: 'TUBE', hargaJual: 10000, stokMin: 10, updatedAt: baseTime, updatedBy: 'Ica' },
    { id: 'p12', kode: 'A0012', nama: 'LICOKALK', sediaan: 'STRIP', satuan: 'BOX', hargaJual: 6000, stokMin: 10, updatedAt: baseTime, updatedBy: 'Ica' },
    { id: 'p13', kode: 'A0013', nama: 'MINYAK KAPAK BESAR', sediaan: 'BOTOL', satuan: 'BOTOL', hargaJual: 45000, stokMin: 5, updatedAt: baseTime, updatedBy: 'Ica' },
    { id: 'p14', kode: 'A0014', nama: 'TELON MY BABY', sediaan: 'BOTOL', satuan: 'BOTOL', hargaJual: 24000, stokMin: 8, updatedAt: baseTime, updatedBy: 'Ica' },
    { id: 'p15', kode: 'A0015', nama: 'ERLA TM', sediaan: 'BOTOL', satuan: 'BOTOL', hargaJual: 17000, stokMin: 8, updatedAt: baseTime, updatedBy: 'Ica' },
    { id: 'p16', kode: 'A0016', nama: 'REPASS', sediaan: 'STRIP', satuan: 'BOX', hargaJual: 8000, stokMin: 10, updatedAt: baseTime, updatedBy: 'Ica' },
    { id: 'p17', kode: 'A0017', nama: 'TISSU', sediaan: 'PIECES', satuan: 'BUNGKUS', hargaJual: 9000, stokMin: 10, updatedAt: baseTime, updatedBy: 'Ica' },
    { id: 'p18', kode: 'A0018', nama: 'PIXY CREAM', sediaan: 'CREAM', satuan: 'PIECES', hargaJual: 45000, stokMin: 5, updatedAt: baseTime, updatedBy: 'Ica' }
  ]

  const initStocks = {
    p1: 87, p2: 99, p3: 100, p4: 100, p5: 99, p6: 99, p7: 98, p8: 107,
    p9: 47, p10: 90, p11: 35, p12: 40, p13: 12, p14: 14, p15: 9, p16: 30, p17: 25, p18: 6
  }

  const racikanTemplates = [
    { id: 'rt1', nama: 'R Demam', hargaDefault: 49000, komponen: [{ productId: 'p9', qty: 1 }, { productId: 'p10', qty: 1 }] },
    { id: 'rt2', nama: '1/2 R Demam', hargaDefault: 35000, komponen: [{ productId: 'p9', qty: 1 }] },
    { id: 'rt3', nama: 'R Pegal', hargaDefault: 55000, komponen: [{ productId: 'p8', qty: 1 }, { productId: 'p9', qty: 1 }] },
    { id: 'rt4', nama: 'R AU', hargaDefault: 55000, komponen: [{ productId: 'p3', qty: 1 }, { productId: 'p10', qty: 1 }] },
    { id: 'rt5', nama: 'R. Gatal', hargaDefault: 50000, komponen: [{ productId: 'p6', qty: 1 }, { productId: 'p10', qty: 1 }] },
    { id: 'rt6', nama: 'R. Gigi', hargaDefault: 55000, komponen: [{ productId: 'p7', qty: 1 }, { productId: 'p9', qty: 1 }] },
    { id: 'rt7', nama: 'Salep Racik', hargaDefault: 20000, komponen: [{ productId: 'p11', qty: 1 }] }
  ]

  const stockLedger = products.map((p, i) => ({
    id: `LED-INIT-${String(i + 1).padStart(3, '0')}`,
    productId: p.id,
    kodeProduk: p.kode,
    namaProduk: p.nama,
    tipe: 'stok_awal',
    qtyDelta: initStocks[p.id] || 20,
    referensiTipe: 'init',
    referensiId: 'INIT-2026-12',
    labelSumber: 'Stok Awal Periode',
    dibuatOleh: 'Owner / Abi',
    dibuatPada: '2026-12-22T07:30:00+07:00'
  }))

  const sales = [
    {
      id: 'TRX-20261222-001', tanggal: '2026-12-22', waktu: '08:15', metode: 'transfer', total: 55000, status: 'active',
      dibuatOleh: 'Ica', dibuatPada: '2026-12-22T08:15:00+07:00',
      items: [{
        id: 'IT-1', tipe: 'racikan', nama: 'R AU', racikanTemplateId: 'rt4', qty: 1, hargaSatuan: 55000, subtotal: 55000,
        komponen: [
          { productId: 'p3', kodeProduk: 'A0003', namaProduk: 'ALLOFAR 100MG', qty: 1 },
          { productId: 'p10', kodeProduk: 'A0010', namaProduk: 'DEXTEEM PLUS', qty: 1 }
        ]
      }]
    },
    {
      id: 'TRX-20261222-002', tanggal: '2026-12-22', waktu: '09:10', metode: 'transfer', total: 8000, status: 'active',
      dibuatOleh: 'Ica', dibuatPada: '2026-12-22T09:10:00+07:00',
      items: [{
        id: 'IT-2', tipe: 'produk', nama: 'AMLODIPINE 10MG HJ', qty: 1, hargaSatuan: 8000, subtotal: 8000,
        komponen: [{ productId: 'p2', kodeProduk: 'A0002', namaProduk: 'AMLODIPINE 10MG HJ', qty: 1 }]
      }]
    },
    {
      id: 'TRX-20261222-003', tanggal: '2026-12-22', waktu: '10:05', metode: 'cash', total: 55000, status: 'active',
      dibuatOleh: 'Ica', dibuatPada: '2026-12-22T10:05:00+07:00',
      items: [{
        id: 'IT-3', tipe: 'racikan', nama: 'R Pegal', racikanTemplateId: 'rt3', qty: 1, hargaSatuan: 55000, subtotal: 55000,
        komponen: [
          { productId: 'p8', kodeProduk: 'A0008', namaProduk: 'WIROS', qty: 1 },
          { productId: 'p9', kodeProduk: 'A0009', namaProduk: 'GRATHEOS', qty: 1 }
        ]
      }]
    },
    {
      id: 'TRX-20261222-004', tanggal: '2026-12-22', waktu: '10:42', metode: 'transfer', total: 45000, status: 'active',
      dibuatOleh: 'Ica', dibuatPada: '2026-12-22T10:42:00+07:00',
      items: [{
        id: 'IT-4', tipe: 'produk', nama: 'MINYAK KAPAK BESAR', qty: 1, hargaSatuan: 45000, subtotal: 45000,
        komponen: [{ productId: 'p13', kodeProduk: 'A0013', namaProduk: 'MINYAK KAPAK BESAR', qty: 1 }]
      }]
    },
    {
      id: 'TRX-20261222-005', tanggal: '2026-12-22', waktu: '11:02', metode: 'cash', total: 245000, status: 'active',
      dibuatOleh: 'Ica', dibuatPada: '2026-12-22T11:02:00+07:00',
      items: [{
        id: 'IT-5', tipe: 'racikan', nama: 'R Demam', racikanTemplateId: 'rt1', qty: 5, hargaSatuan: 49000, subtotal: 245000,
        komponen: [
          { productId: 'p9', kodeProduk: 'A0009', namaProduk: 'GRATHEOS', qty: 1 },
          { productId: 'p10', kodeProduk: 'A0010', namaProduk: 'DEXTEEM PLUS', qty: 1 }
        ]
      }]
    }
  ]

  let ledIdx = 1
  for (const s of sales) {
    for (const it of s.items) {
      for (const c of it.komponen) {
        stockLedger.push({
          id: `LED-SEED-${String(ledIdx++).padStart(3, '0')}`,
          productId: c.productId,
          kodeProduk: c.kodeProduk,
          namaProduk: c.namaProduk,
          tipe: it.tipe === 'racikan' ? 'keluar_racikan' : 'keluar_produk',
          qtyDelta: -(c.qty * it.qty),
          referensiTipe: 'sale',
          referensiId: s.id,
          labelSumber: it.tipe === 'racikan' ? `Racikan: ${it.nama} (${s.id})` : `Jual: ${it.nama} (${s.id})`,
          dibuatOleh: s.dibuatOleh,
          dibuatPada: s.dibuatPada
        })
      }
    }
  }

  const expenses = [
    { id: 'EXP-20261222-001', tanggal: '2026-12-22', keterangan: 'Makan Ber2 @20.000', nominal: 40000, kategori: 'makan', status: 'active', dibuatOleh: 'Ica', dibuatPada: '2026-12-22T12:10:00+07:00' },
    { id: 'EXP-20261222-002', tanggal: '2026-12-22', keterangan: 'Investor', nominal: 500000, kategori: 'modal_investor', status: 'active', dibuatOleh: 'Owner / Abi', dibuatPada: '2026-12-22T09:30:00+07:00' },
    { id: 'EXP-20261222-003', tanggal: '2026-12-22', keterangan: 'Sales Madu Enak', nominal: 237000, kategori: 'belanja_sales', status: 'active', dibuatOleh: 'Ica', dibuatPada: '2026-12-22T10:20:00+07:00' },
    { id: 'EXP-20261222-004', tanggal: '2026-12-22', keterangan: 'Bensin Belanja', nominal: 30000, kategori: 'operasional', status: 'active', dibuatOleh: 'Ica', dibuatPada: '2026-12-22T10:50:00+07:00' },
    { id: 'EXP-20261222-005', tanggal: '2026-12-22', keterangan: 'Sales Dodo', nominal: 341000, kategori: 'belanja_sales', status: 'active', dibuatOleh: 'Ica', dibuatPada: '2026-12-22T13:15:00+07:00' },
    { id: 'EXP-20261222-006', tanggal: '2026-12-22', keterangan: 'Belanja Uang Icha', nominal: 400000, kategori: 'belanja_sales', status: 'active', dibuatOleh: 'Ica', dibuatPada: '2026-12-22T15:00:00+07:00' }
  ]

  const priceHistory = [
    {
      id: 'PRH-SEED-001',
      productId: 'p13',
      kodeProduk: 'A0013',
      namaProduk: 'MINYAK KAPAK BESAR',
      hargaLama: 42000,
      hargaBaru: 45000,
      diubahPada: '2026-12-20T14:20:00+07:00',
      diubahOleh: 'Owner / Abi',
      catatan: 'Penyesuaian harga distributor'
    }
  ]

  return { actors, currentActorId: 'ica', products, racikanTemplates, stockLedger, sales, expenses, priceHistory }
}
