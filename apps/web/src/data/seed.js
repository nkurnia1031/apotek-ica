import { INIT_SEED_REF_ID, LEDGER_TYPES, RECORD_STATUS, buildSaleLedgerEntries } from '@/constants/domain'

export function createSeedState() {
  const baseTime = '2026-12-22T09:00:00+07:00'
  const actors = [
    { id: 'ica', nama: 'Ica', peran: 'kasir', aktif: true },
    { id: 'owner', nama: 'Owner / Abi', peran: 'owner', aktif: true }
  ]

  // 10 SKU dari KATALOG STOK.xlsx (A0001-A0010) + item populer 22 Des 2026
  const products = [
    { id: 'p1', kode: 'A0001', nama: 'AMLODIPINE 5MG', sediaan: 'STRIP', satuan: 'BOX', hargaJual: 8000, hargaBeli: 5500, stokMin: 15, aktif: true, foto: 'https://commons.wikimedia.org/wiki/Special:FilePath/Amlodipin_Sandoz_bottle.jpg?width=400', updatedAt: baseTime, updatedBy: 'ica' },
    { id: 'p2', kode: 'A0002', nama: 'AMLODIPINE 10MG HJ', sediaan: 'STRIP', satuan: 'BOX', hargaJual: 8000, hargaBeli: 5500, stokMin: 15, aktif: true, foto: 'https://commons.wikimedia.org/wiki/Special:FilePath/Norvasc_Amlodipine.jpg?width=400', updatedAt: baseTime, updatedBy: 'ica' },
    { id: 'p3', kode: 'A0003', nama: 'ALLOFAR 100MG', sediaan: 'STRIP', satuan: 'BOX', hargaJual: 10000, hargaBeli: 7000, stokMin: 10, aktif: true, foto: 'https://commons.wikimedia.org/wiki/Special:FilePath/Milurit_100mg_allopurinolum.jpg?width=400', updatedAt: baseTime, updatedBy: 'ica' },
    { id: 'p4', kode: 'A0004', nama: 'ALLOFAR 300MG', sediaan: 'STRIP', satuan: 'BOX', hargaJual: 15000, hargaBeli: 10500, stokMin: 10, aktif: true, foto: 'https://commons.wikimedia.org/wiki/Special:FilePath/Milurit_300_mg_tbl.jpg?width=400', updatedAt: baseTime, updatedBy: 'ica' },
    { id: 'p5', kode: 'A0005', nama: 'BIDAKTAM', sediaan: 'STRIP', satuan: 'BOX', hargaJual: 12000, hargaBeli: 8500, stokMin: 10, aktif: true, foto: 'https://commons.wikimedia.org/wiki/Special:FilePath/Generic_amoxicillin-clavulanic_acid_tablets_with_875mg_amoxicillin.jpg?width=400', updatedAt: baseTime, updatedBy: 'ica' },
    { id: 'p6', kode: 'A0006', nama: 'CETIRIZINE HJ', sediaan: 'STRIP', satuan: 'BOX', hargaJual: 10000, hargaBeli: 6500, stokMin: 15, aktif: true, foto: 'https://commons.wikimedia.org/wiki/Special:FilePath/Zyrtec-D_blister_pack.png?width=400', updatedAt: baseTime, updatedBy: 'ica' },
    { id: 'p7', kode: 'A0007', nama: 'DEXANTA', sediaan: 'STRIP', satuan: 'BOX', hargaJual: 10000, hargaBeli: 7000, stokMin: 10, aktif: true, foto: 'https://commons.wikimedia.org/wiki/Special:FilePath/Antacid-L478.jpg?width=400', updatedAt: baseTime, updatedBy: 'ica' },
    { id: 'p8', kode: 'A0008', nama: 'WIROS', sediaan: 'STRIP', satuan: 'BOX', hargaJual: 12000, hargaBeli: 8500, stokMin: 10, aktif: true, foto: 'https://commons.wikimedia.org/wiki/Special:FilePath/Medication_potofen(Ibuprofen).JPG?width=400', updatedAt: baseTime, updatedBy: 'ica' },
    { id: 'p9', kode: 'A0009', nama: 'GRATHEOS', sediaan: 'STRIP', satuan: 'BOX', hargaJual: 15000, hargaBeli: 10000, stokMin: 15, aktif: true, foto: 'https://commons.wikimedia.org/wiki/Special:FilePath/Diclofenac-Sodium-Slow-Release-Tab-20191002_193311.jpg?width=400', updatedAt: baseTime, updatedBy: 'ica' },
    { id: 'p10', kode: 'A0010', nama: 'DEXTEEM PLUS', sediaan: 'STRIP', satuan: 'BOX', hargaJual: 5000, hargaBeli: 3000, stokMin: 15, aktif: true, foto: 'https://commons.wikimedia.org/wiki/Special:FilePath/Sandoz.Methylprednisolone.4mg.jpg?width=400', updatedAt: baseTime, updatedBy: 'ica' },
    { id: 'p11', kode: 'A0011', nama: 'KETOCONAZOLE CREAM', sediaan: 'CREAM', satuan: 'TUBE', hargaJual: 10000, hargaBeli: 6500, stokMin: 10, aktif: true, foto: 'https://commons.wikimedia.org/wiki/Special:FilePath/Tube_of_hydrocortisone_cream.jpg?width=400', updatedAt: baseTime, updatedBy: 'ica' },
    { id: 'p12', kode: 'A0012', nama: 'LICOKALK', sediaan: 'STRIP', satuan: 'BOX', hargaJual: 6000, hargaBeli: 4000, stokMin: 10, aktif: true, foto: 'https://commons.wikimedia.org/wiki/Special:FilePath/500_mg_calcium_supplements_with_vitamin_D.jpg?width=400', updatedAt: baseTime, updatedBy: 'ica' },
    { id: 'p13', kode: 'A0013', nama: 'MINYAK KAPAK BESAR', sediaan: 'BOTOL', satuan: 'BOTOL', hargaJual: 45000, hargaBeli: 36000, stokMin: 5, aktif: true, foto: 'https://commons.wikimedia.org/wiki/Special:FilePath/Eucalyptus_oil_(2026).jpg?width=400', updatedAt: baseTime, updatedBy: 'ica' },
    { id: 'p14', kode: 'A0014', nama: 'TELON MY BABY', sediaan: 'BOTOL', satuan: 'BOTOL', hargaJual: 24000, hargaBeli: 19000, stokMin: 8, aktif: true, foto: 'https://commons.wikimedia.org/wiki/Special:FilePath/Mineral_oil_bottle,_front.jpg?width=400', updatedAt: baseTime, updatedBy: 'ica' },
    { id: 'p15', kode: 'A0015', nama: 'ERLA TM', sediaan: 'BOTOL', satuan: 'BOTOL', hargaJual: 17000, hargaBeli: 13000, stokMin: 8, aktif: true, foto: 'https://commons.wikimedia.org/wiki/Special:FilePath/Eye_Drops_-_eye_lubricant.jpg?width=400', updatedAt: baseTime, updatedBy: 'ica' },
    { id: 'p16', kode: 'A0016', nama: 'REPASS', sediaan: 'STRIP', satuan: 'BOX', hargaJual: 8000, hargaBeli: 5500, stokMin: 10, aktif: true, foto: 'https://commons.wikimedia.org/wiki/Special:FilePath/Biogesic_branded_paracetamol_500mg_(500_side).jpg?width=400', updatedAt: baseTime, updatedBy: 'ica' },
    { id: 'p17', kode: 'A0017', nama: 'TISSU', sediaan: 'PIECES', satuan: 'BUNGKUS', hargaJual: 9000, hargaBeli: 6500, stokMin: 10, aktif: true, foto: 'https://commons.wikimedia.org/wiki/Special:FilePath/Tissue_(46057881222).jpg?width=400', updatedAt: baseTime, updatedBy: 'ica' },
    { id: 'p18', kode: 'A0018', nama: 'PIXY CREAM', sediaan: 'CREAM', satuan: 'PIECES', hargaJual: 45000, hargaBeli: 36000, stokMin: 5, aktif: true, foto: 'https://commons.wikimedia.org/wiki/Special:FilePath/Person_applies_cream_for_skin_from_a_jar_closeup.jpg?width=400', updatedAt: baseTime, updatedBy: 'ica' },
    { id: 'p19', kode: 'A0019', nama: 'COTTON BUD', sediaan: 'PIECES', satuan: 'BUNGKUS', hargaJual: 6000, hargaBeli: 4000, stokMin: 10, aktif: true, foto: 'https://commons.wikimedia.org/wiki/Special:FilePath/Q-Tips_German_Pack.jpg?width=400', updatedAt: baseTime, updatedBy: 'ica' }
  ]

  const initStocks = {
    p1: 87, p2: 99, p3: 100, p4: 100, p5: 99, p6: 99, p7: 98, p8: 107,
    p9: 27, p10: 60, p11: 35, p12: 40, p13: 12, p14: 14, p15: 9, p16: 30, p17: 25, p18: 6, p19: 20
  }

  // Realistis FEFO expired date per SKU (beberapa dekat ED <= 90 hari dari 2026-12-22)
  const initExpiredDates = {
    p1: '2027-08-31', p2: '2027-09-30', p3: '2027-07-31', p4: '2027-11-30',
    p5: '2027-06-30', p6: '2027-10-31', p7: '2027-05-31', p8: '2027-08-15',
    p9: '2027-02-15', p10: '2027-03-10', p11: '2027-09-15', p12: '2027-12-31',
    p13: '2028-06-30', p14: '2027-11-15', p15: '2027-02-28', p16: '2027-10-15',
    p17: '2028-12-31', p18: '2027-07-15', p19: '2028-12-31'
  }

  const racikanTemplates = [
    { id: 'rt1', nama: 'R Demam', hargaDefault: 49000, aktif: true },
    { id: 'rt2', nama: '1/2 R Demam', hargaDefault: 35000, aktif: true },
    { id: 'rt3', nama: 'R Pegal', hargaDefault: 55000, aktif: true },
    { id: 'rt8', nama: '1/2 R Pegal', hargaDefault: 35000, aktif: true },
    { id: 'rt4', nama: 'R AU', hargaDefault: 55000, aktif: true },
    { id: 'rt5', nama: 'R. Gatal', hargaDefault: 50000, aktif: true },
    { id: 'rt6', nama: 'R. Gigi', hargaDefault: 55000, aktif: true },
    { id: 'rt7', nama: 'Salep Racik', hargaDefault: 20000, aktif: true }
  ]

  const stockLedger = products.map((p, i) => ({
    id: `LED-INIT-${String(i + 1).padStart(3, '0')}`,
    productId: p.id,
    kodeProduk: p.kode,
    namaProduk: p.nama,
    expiredDate: initExpiredDates[p.id] || '2027-12-31',
    tipe: LEDGER_TYPES.STOK_AWAL,
    qtyDelta: initStocks[p.id] || 20,
    referensiTipe: 'init',
    referensiId: INIT_SEED_REF_ID,
    labelSumber: 'Stok Awal Periode',
    dibuatOleh: 'owner',
    dibuatPada: '2026-12-22T07:30:00+07:00'
  }))

  // Sample Penerimaan Barang (Nota Supplier) — membentuk batch FEFO kedua untuk p9 & p10
  const stockReceipts = [
    {
      id: 'RCV-20261222-001',
      tanggal: '2026-12-22',
      noNota: 'FAK-KF-1222',
      supplier: 'PBF Kimia Farma',
      catatan: 'Restock obat racikan demam',
      totalBeli: 290000,
      status: RECORD_STATUS.ACTIVE,
      dibuatOleh: 'ica',
      dibuatPada: '2026-12-22T08:00:00+07:00',
      items: [
        { productId: 'p9', kodeProduk: 'A0009', namaProduk: 'GRATHEOS', qty: 20, expiredDate: '2028-06-30', hargaBeli: 10000 },
        { productId: 'p10', kodeProduk: 'A0010', namaProduk: 'DEXTEEM PLUS', qty: 30, expiredDate: '2028-04-30', hargaBeli: 3000 }
      ]
    }
  ]

  for (const r of stockReceipts) {
    r.items.forEach((it, idx) => {
      stockLedger.push({
        id: `LED-RCV-${String(idx + 1).padStart(3, '0')}`,
        productId: it.productId,
        kodeProduk: it.kodeProduk,
        namaProduk: it.namaProduk,
        expiredDate: it.expiredDate,
        tipe: LEDGER_TYPES.MASUK,
        qtyDelta: it.qty,
        referensiTipe: 'receipt',
        referensiId: r.id,
        labelSumber: `Nota ${r.noNota} (${r.supplier})`,
        catatan: r.catatan,
        dibuatOleh: r.dibuatOleh,
        dibuatPada: r.dibuatPada
      })
    })
  }

  const sales = [
    {
      id: 'TRX-20261222-001', tanggal: '2026-12-22', waktu: '08:15', metode: 'transfer', total: 55000, status: RECORD_STATUS.ACTIVE,
      dibuatOleh: 'ica', dibuatPada: '2026-12-22T08:15:00+07:00',
      items: [{
        id: 'IT-1', tipe: 'racikan', nama: 'R AU', racikanTemplateId: 'rt4', qty: 1, hargaSatuan: 55000, subtotal: 55000,
        komponen: []
      }]
    },
    {
      id: 'TRX-20261222-002', tanggal: '2026-12-22', waktu: '09:10', metode: 'transfer', total: 8000, status: RECORD_STATUS.ACTIVE,
      dibuatOleh: 'ica', dibuatPada: '2026-12-22T09:10:00+07:00',
      items: [{
        id: 'IT-2', tipe: 'produk', nama: 'AMLODIPINE 10MG HJ', productId: 'p2', qty: 1, hargaSatuan: 8000, subtotal: 8000,
        komponen: [{ productId: 'p2', kodeProduk: 'A0002', namaProduk: 'AMLODIPINE 10MG HJ', qty: 1, expiredDate: '2027-09-30' }]
      }]
    },
    {
      id: 'TRX-20261222-003', tanggal: '2026-12-22', waktu: '10:05', metode: 'cash', total: 55000, status: RECORD_STATUS.ACTIVE,
      dibuatOleh: 'ica', dibuatPada: '2026-12-22T10:05:00+07:00',
      items: [{
        id: 'IT-3', tipe: 'racikan', nama: 'R Pegal', racikanTemplateId: 'rt3', qty: 1, hargaSatuan: 55000, subtotal: 55000,
        komponen: []
      }]
    },
    {
      id: 'TRX-20261222-004', tanggal: '2026-12-22', waktu: '10:42', metode: 'transfer', total: 45000, status: RECORD_STATUS.ACTIVE,
      dibuatOleh: 'ica', dibuatPada: '2026-12-22T10:42:00+07:00',
      items: [{
        id: 'IT-4', tipe: 'produk', nama: 'MINYAK KAPAK BESAR', productId: 'p13', qty: 1, hargaSatuan: 45000, subtotal: 45000,
        komponen: [{ productId: 'p13', kodeProduk: 'A0013', namaProduk: 'MINYAK KAPAK BESAR', qty: 1, expiredDate: '2028-06-30' }]
      }]
    },
    {
      id: 'TRX-20261222-005', tanggal: '2026-12-22', waktu: '11:02', metode: 'cash', total: 245000, status: RECORD_STATUS.ACTIVE,
      dibuatOleh: 'ica', dibuatPada: '2026-12-22T11:02:00+07:00',
      items: [{
        id: 'IT-5', tipe: 'racikan', nama: 'R Demam', racikanTemplateId: 'rt1', qty: 5, hargaSatuan: 49000, subtotal: 245000,
        komponen: []
      }]
    }
  ]

  let ledIdx = 1
  for (const s of sales) {
    stockLedger.push(
      ...buildSaleLedgerEntries(s, () => `LED-SEED-${String(ledIdx++).padStart(3, '0')}`)
    )
  }

  const expenses = [
    { id: 'EXP-20261222-001', tanggal: '2026-12-22', keterangan: 'Makan Ber2 @20.000', nominal: 40000, kategori: 'makan', status: RECORD_STATUS.ACTIVE, dibuatOleh: 'ica', dibuatPada: '2026-12-22T12:10:00+07:00' },
    { id: 'EXP-20261222-002', tanggal: '2026-12-22', keterangan: 'Investor', nominal: 500000, kategori: 'modal_investor', status: RECORD_STATUS.ACTIVE, dibuatOleh: 'owner', dibuatPada: '2026-12-22T09:30:00+07:00' },
    { id: 'EXP-20261222-003', tanggal: '2026-12-22', keterangan: 'Sales Madu Enak', nominal: 237000, kategori: 'belanja_sales', status: RECORD_STATUS.ACTIVE, dibuatOleh: 'ica', dibuatPada: '2026-12-22T10:20:00+07:00' },
    { id: 'EXP-20261222-004', tanggal: '2026-12-22', keterangan: 'Bensin Belanja', nominal: 30000, kategori: 'operasional', status: RECORD_STATUS.ACTIVE, dibuatOleh: 'ica', dibuatPada: '2026-12-22T10:50:00+07:00' },
    { id: 'EXP-20261222-005', tanggal: '2026-12-22', keterangan: 'Sales Dodo', nominal: 341000, kategori: 'belanja_sales', status: RECORD_STATUS.ACTIVE, dibuatOleh: 'ica', dibuatPada: '2026-12-22T13:15:00+07:00' },
    { id: 'EXP-20261222-006', tanggal: '2026-12-22', keterangan: 'Belanja Uang Icha', nominal: 400000, kategori: 'belanja_sales', status: RECORD_STATUS.ACTIVE, dibuatOleh: 'ica', dibuatPada: '2026-12-22T15:00:00+07:00' }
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
      diubahOleh: 'owner',
      catatan: 'Penyesuaian harga distributor'
    }
  ]

  return { actors, currentActorId: 'ica', products, racikanTemplates, stockLedger, stockReceipts, sales, expenses, priceHistory }
}
