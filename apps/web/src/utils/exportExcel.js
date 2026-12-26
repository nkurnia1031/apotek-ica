import ExcelJS from 'exceljs'
import { catLabel } from '@/utils/format'

const COLORS = {
  forest: 'FF14533C',
  forestSoft: 'FFE6F2EC',
  ink: 'FF17211C',
  paper: 'FFF6F4EF',
  zebra: 'FFFAF9F6',
  line: 'FFD8D3C8',
  muted: 'FF5F6B64',
  white: 'FFFFFFFF',
  dangerText: 'FFA62626',
  dangerSoft: 'FFFDECEC'
}

const RP_FORMAT = '"Rp" #,##0;-"Rp" #,##0;"-"'

const THIN_BORDER = {
  top: { style: 'thin', color: { argb: COLORS.line } },
  left: { style: 'thin', color: { argb: COLORS.line } },
  bottom: { style: 'thin', color: { argb: COLORS.line } },
  right: { style: 'thin', color: { argb: COLORS.line } }
}

const TOTAL_BORDER = {
  top: { style: 'thin', color: { argb: COLORS.forest } },
  left: { style: 'thin', color: { argb: COLORS.line } },
  bottom: { style: 'double', color: { argb: COLORS.forest } },
  right: { style: 'thin', color: { argb: COLORS.line } }
}

function formatDateId(dateStr) {
  if (!dateStr) return '-'
  const d = new Date(`${dateStr}T12:00:00`)
  if (Number.isNaN(d.getTime())) return dateStr
  return d.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  })
}

function formatMonthId(monthStr) {
  if (!monthStr) return '-'
  const d = new Date(`${monthStr}-01T12:00:00`)
  if (Number.isNaN(d.getTime())) return monthStr
  return d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })
}

function formatSaleItems(sale) {
  return (sale.items || [])
    .map((it) => (it.qty > 1 ? `${it.nama} (${it.qty})` : it.nama))
    .join(', ')
}

function saleStatusLabel(sale) {
  return sale.status === 'reversed' ? 'BATAL' : 'LUNAS'
}

function metodeLabel(metode) {
  if (metode === 'cash') return 'Cash'
  if (metode === 'transfer') return 'Transfer'
  return String(metode || '-').toUpperCase()
}

function styleBanner(ws, range, title, subtitleRange, subtitle) {
  ws.mergeCells(range)
  const titleCell = ws.getCell(range.split(':')[0])
  titleCell.value = title
  titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: COLORS.white } }
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.forest } }
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 }
  ws.getRow(titleCell.row).height = 28

  ws.mergeCells(subtitleRange)
  const subCell = ws.getCell(subtitleRange.split(':')[0])
  subCell.value = subtitle
  subCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: COLORS.muted } }
  subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.paper } }
  subCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 }
  ws.getRow(subCell.row).height = 20
}

function styleTableHeader(row, startCol, endCol, bgColor = COLORS.ink) {
  row.height = 24
  for (let c = startCol; c <= endCol; c++) {
    const cell = row.getCell(c)
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: COLORS.white } }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgColor } }
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }
    cell.border = THIN_BORDER
  }
}

function applyRowStyle(row, startCol, endCol, { zebra = false, strike = false, bg = null } = {}) {
  row.height = 21
  const fillArgb = bg || (zebra ? COLORS.zebra : COLORS.white)
  for (let c = startCol; c <= endCol; c++) {
    const cell = row.getCell(c)
    cell.font = {
      name: 'Calibri',
      size: 10,
      strike,
      color: { argb: strike ? COLORS.muted : COLORS.ink }
    }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fillArgb } }
    cell.border = THIN_BORDER
    if (!cell.alignment) {
      cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true }
    }
  }
}

function applyStatusBadge(cell, statusText) {
  cell.alignment = { vertical: 'middle', horizontal: 'center' }
  if (statusText === 'BATAL') {
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: COLORS.dangerText } }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.dangerSoft } }
  } else {
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: COLORS.forest } }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.forestSoft } }
  }
}

async function downloadWorkbook(workbook, filename) {
  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

/**
 * Build styled daily sales workbook for KasirView.
 */
export function buildSalesWorkbook({ date, sales, summary, getActorName }) {
  const wb = new ExcelJS.Workbook()
  wb.creator = 'Aplikasi Apotek'
  wb.created = new Date()

  const ws = wb.addWorksheet('Penjualan Harian', {
    views: [{ state: 'frozen', ySplit: 8 }],
    pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
  })

  ws.columns = [
    { key: 'no', width: 6 },
    { key: 'id', width: 19 },
    { key: 'jam', width: 8 },
    { key: 'items', width: 42 },
    { key: 'metode', width: 12 },
    { key: 'diskon', width: 14 },
    { key: 'total', width: 16 },
    { key: 'status', width: 11 },
    { key: 'kasir', width: 14 }
  ]

  styleBanner(
    ws,
    'A1:I1',
    'LAPORAN PENJUALAN HARIAN — APLIKASI APOTEK',
    'A2:I2',
    `Hari & Tanggal: ${formatDateId(date)}   |   Dicetak: ${new Date().toLocaleString('id-ID')}`
  )

  // Compact KPI summary strip (Row 4-5)
  ws.getRow(3).height = 8
  const kpiHeaders = ['Masuk Hari Ini', 'Cash', 'Transfer', 'Total Diskon', 'Nota Aktif']
  const kpiValues = [
    summary.totalPemasukan || 0,
    summary.totalCash || 0,
    summary.totalTransfer || 0,
    summary.totalDiskon || 0,
    summary.activeSalesCount || 0
  ]
  const kpiRanges = [
    ['A', 'B'],
    ['C', 'D'],
    ['E', 'F'],
    ['G', 'H'],
    ['I', 'I']
  ]

  ws.getRow(4).height = 19
  ws.getRow(5).height = 24
  kpiRanges.forEach(([start, end], i) => {
    if (start !== end) {
      ws.mergeCells(`${start}4:${end}4`)
      ws.mergeCells(`${start}5:${end}5`)
    }
    const hCell = ws.getCell(`${start}4`)
    hCell.value = kpiHeaders[i]
    hCell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: COLORS.muted } }
    hCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.paper } }
    hCell.alignment = { vertical: 'middle', horizontal: 'center' }
    hCell.border = THIN_BORDER

    const vCell = ws.getCell(`${start}5`)
    vCell.value = kpiValues[i]
    vCell.font = {
      name: 'Calibri',
      size: 11,
      bold: true,
      color: { argb: i === 0 ? COLORS.forest : COLORS.ink }
    }
    vCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: i === 0 ? COLORS.forestSoft : COLORS.white } }
    vCell.alignment = { vertical: 'middle', horizontal: i === 4 ? 'center' : 'right' }
    if (i < 4) vCell.numFmt = RP_FORMAT
    vCell.border = THIN_BORDER
  })

  ws.getRow(6).height = 10

  // Section header
  ws.mergeCells('A7:I7')
  const sec = ws.getCell('A7')
  sec.value = 'DAFTAR TRANSAKSI PENJUALAN'
  sec.font = { name: 'Calibri', size: 10, bold: true, color: { argb: COLORS.forest } }
  sec.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.forestSoft } }
  sec.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 }
  ws.getRow(7).height = 22

  // Table header row (row 8)
  const headerRow = ws.getRow(8)
  headerRow.values = ['No', 'No. Nota', 'Jam', 'Barang / Resep', 'Metode', 'Diskon', 'Total', 'Status', 'Kasir']
  styleTableHeader(headerRow, 1, 9, COLORS.ink)

  let activeTotal = 0
  let activeDiskon = 0

  sales.forEach((s, idx) => {
    const isRev = s.status === 'reversed'
    if (!isRev) {
      activeTotal += Number(s.total) || 0
      activeDiskon += Number(s.diskonNominal) || 0
    }
    const row = ws.addRow([
      idx + 1,
      s.id,
      s.waktu || '-',
      formatSaleItems(s),
      metodeLabel(s.metode),
      Number(s.diskonNominal) || 0,
      Number(s.total) || 0,
      saleStatusLabel(s),
      getActorName ? getActorName(s.dibuatOleh) : (s.dibuatOleh || '-')
    ])
    applyRowStyle(row, 1, 9, {
      zebra: idx % 2 === 1,
      strike: isRev,
      bg: isRev ? COLORS.dangerSoft : null
    })
    row.getCell(1).alignment = { vertical: 'middle', horizontal: 'center' }
    row.getCell(2).alignment = { vertical: 'middle', horizontal: 'center' }
    row.getCell(3).alignment = { vertical: 'middle', horizontal: 'center' }
    row.getCell(4).alignment = { vertical: 'middle', horizontal: 'left', wrapText: true }
    row.getCell(5).alignment = { vertical: 'middle', horizontal: 'center' }
    row.getCell(6).alignment = { vertical: 'middle', horizontal: 'right' }
    row.getCell(6).numFmt = RP_FORMAT
    row.getCell(7).alignment = { vertical: 'middle', horizontal: 'right' }
    row.getCell(7).numFmt = RP_FORMAT
    row.getCell(7).font = { name: 'Calibri', size: 10, bold: !isRev, strike: isRev, color: { argb: isRev ? COLORS.muted : COLORS.ink } }
    applyStatusBadge(row.getCell(8), saleStatusLabel(s))
    row.getCell(9).alignment = { vertical: 'middle', horizontal: 'center' }
  })

  if (!sales.length) {
    const emptyRow = ws.addRow(['', 'Belum ada transaksi penjualan pada tanggal ini.'])
    ws.mergeCells(`B${emptyRow.number}:I${emptyRow.number}`)
    applyRowStyle(emptyRow, 1, 9)
    emptyRow.getCell(2).alignment = { vertical: 'middle', horizontal: 'center' }
    emptyRow.getCell(2).font = { name: 'Calibri', size: 10, italic: true, color: { argb: COLORS.muted } }
  }

  // Total row
  const totalRow = ws.addRow(['', 'TOTAL PENJUALAN AKTIF', '', '', '', activeDiskon, activeTotal, '', ''])
  ws.mergeCells(`B${totalRow.number}:E${totalRow.number}`)
  totalRow.height = 24
  for (let c = 1; c <= 9; c++) {
    const cell = totalRow.getCell(c)
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: COLORS.forest } }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.forestSoft } }
    cell.border = TOTAL_BORDER
  }
  totalRow.getCell(2).alignment = { vertical: 'middle', horizontal: 'right' }
  ;[6, 7].forEach((c) => {
    totalRow.getCell(c).alignment = { vertical: 'middle', horizontal: 'right' }
    totalRow.getCell(c).numFmt = RP_FORMAT
  })

  return wb
}

/**
 * Build multi-sheet styled financial report workbook for LaporanView.
 */
export function buildReportWorkbook({
  period,
  activeDate,
  activeMonth,
  sales,
  expenses,
  summary,
  getActorName
}) {
  const wb = new ExcelJS.Workbook()
  wb.creator = 'Aplikasi Apotek'
  wb.created = new Date()

  const periodLabel = period === 'harian' ? formatDateId(activeDate) : formatMonthId(activeMonth)
  const periodTag = period === 'harian' ? 'HARIAN' : 'BULANAN'

  // =========================================================================
  // SHEET 1: Ringkasan & Format Arus Kas (Familiar side-by-side Ica layout)
  // =========================================================================
  const wsSum = wb.addWorksheet('Ringkasan & Arus Kas', {
    pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
  })

  wsSum.columns = [
    { width: 6 },   // A: No (Sales)
    { width: 12 },  // B: Tanggal
    { width: 34 },  // C: Racikan / Resep / Barang
    { width: 15 },  // D: Harga
    { width: 12 },  // E: Cash/Transfer
    { width: 3 },   // F: Spacer
    { width: 6 },   // G: No (Expense)
    { width: 12 },  // H: Tanggal
    { width: 30 },  // I: Keterangan
    { width: 16 },  // J: Kategori
    { width: 15 }   // K: Nominal
  ]

  styleBanner(
    wsSum,
    'A1:K1',
    `LAPORAN KEUANGAN ${periodTag} — APLIKASI APOTEK`,
    'A2:K2',
    `Periode: ${periodLabel}   |   Dicetak: ${new Date().toLocaleString('id-ID')}`
  )

  wsSum.getRow(3).height = 8

  // Summary financial table (A4:E9) + Ringkasan Transaksi (G4:K7)
  wsSum.mergeCells('A4:E4')
  const sumTitle = wsSum.getCell('A4')
  sumTitle.value = 'RINGKASAN KEUANGAN'
  sumTitle.font = { name: 'Calibri', size: 10, bold: true, color: { argb: COLORS.white } }
  sumTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.forest } }
  sumTitle.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 }
  wsSum.getRow(4).height = 22

  const summaryRows = [
    ['Total Cash', summary.totalCash || 0, false],
    ['Total Transfer', summary.totalTransfer || 0, false],
    ['Total Pemasukan', summary.totalPemasukan || 0, true],
    ['Total Pengeluaran', summary.totalPengeluaran || 0, false],
    ['SISA / BERSIH', summary.sisa || 0, 'highlight']
  ]
  summaryRows.forEach(([label, val, mode], i) => {
    const r = 5 + i
    wsSum.mergeCells(`A${r}:C${r}`)
    wsSum.mergeCells(`D${r}:E${r}`)
    const lCell = wsSum.getCell(`A${r}`)
    const vCell = wsSum.getCell(`D${r}`)
    lCell.value = label
    vCell.value = val
    vCell.numFmt = RP_FORMAT
    vCell.alignment = { vertical: 'middle', horizontal: 'right' }
    lCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 }
    wsSum.getRow(r).height = mode === 'highlight' ? 24 : 20

    const isHl = mode === 'highlight'
    const isBold = mode === true || isHl
    const bg = isHl ? COLORS.forest : mode ? COLORS.forestSoft : i % 2 === 1 ? COLORS.zebra : COLORS.white
    const fg = isHl ? COLORS.white : isBold ? COLORS.forest : COLORS.ink
    for (let c = 1; c <= 5; c++) {
      const cell = wsSum.getRow(r).getCell(c)
      cell.font = { name: 'Calibri', size: isHl ? 11 : 10, bold: isBold, color: { argb: fg } }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } }
      cell.border = THIN_BORDER
    }
  })

  // Right summary block: Statistik Periode
  wsSum.mergeCells('G4:K4')
  const infoTitle = wsSum.getCell('G4')
  infoTitle.value = 'STATISTIK PERIODE'
  infoTitle.font = { name: 'Calibri', size: 10, bold: true, color: { argb: COLORS.white } }
  infoTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.ink } }
  infoTitle.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 }

  const activeExpCount = expenses.filter(e => e.status !== 'reversed').length
  const extraRows = [
    ['Jumlah Nota Penjualan Aktif', `${summary.activeSalesCount || 0} nota`],
    ['Jumlah Catatan Pengeluaran', `${activeExpCount} item`],
    ['Total Diskon Diberikan', summary.totalDiskon || 0]
  ]
  extraRows.forEach(([label, val], i) => {
    const r = 5 + i
    wsSum.mergeCells(`G${r}:I${r}`)
    wsSum.mergeCells(`J${r}:K${r}`)
    const lCell = wsSum.getCell(`G${r}`)
    const vCell = wsSum.getCell(`J${r}`)
    lCell.value = label
    vCell.value = val
    lCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 }
    vCell.alignment = { vertical: 'middle', horizontal: 'right' }
    if (typeof val === 'number') vCell.numFmt = RP_FORMAT
    const bg = i % 2 === 1 ? COLORS.zebra : COLORS.white
    for (let c = 7; c <= 11; c++) {
      const cell = wsSum.getRow(r).getCell(c)
      cell.font = { name: 'Calibri', size: 10, bold: c >= 10, color: { argb: COLORS.ink } }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } }
      cell.border = THIN_BORDER
    }
  })

  wsSum.getRow(10).height = 12

  // Side-by-side section banners (Row 11)
  wsSum.mergeCells('A11:E11')
  const leftSec = wsSum.getCell('A11')
  leftSec.value = 'FORMAT PEMASUKAN PENJUALAN'
  leftSec.font = { name: 'Calibri', size: 10, bold: true, color: { argb: COLORS.forest } }
  leftSec.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.forestSoft } }
  leftSec.alignment = { vertical: 'middle', horizontal: 'center' }
  for (let c = 1; c <= 5; c++) wsSum.getRow(11).getCell(c).border = THIN_BORDER

  wsSum.mergeCells('G11:K11')
  const rightSec = wsSum.getCell('G11')
  rightSec.value = 'FORMAT PENGELUARAN'
  rightSec.font = { name: 'Calibri', size: 10, bold: true, color: { argb: COLORS.dangerText } }
  rightSec.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.dangerSoft } }
  rightSec.alignment = { vertical: 'middle', horizontal: 'center' }
  for (let c = 7; c <= 11; c++) wsSum.getRow(11).getCell(c).border = THIN_BORDER
  wsSum.getRow(11).height = 22

  // Table headers (Row 12)
  const sideHeader = wsSum.getRow(12)
  sideHeader.getCell(1).value = 'No'
  sideHeader.getCell(2).value = 'Tanggal'
  sideHeader.getCell(3).value = 'Resep / Barang'
  sideHeader.getCell(4).value = 'Harga'
  sideHeader.getCell(5).value = 'Bayar'
  styleTableHeader(sideHeader, 1, 5, COLORS.forest)

  sideHeader.getCell(7).value = 'No'
  sideHeader.getCell(8).value = 'Tanggal'
  sideHeader.getCell(9).value = 'Keterangan'
  sideHeader.getCell(10).value = 'Kategori'
  sideHeader.getCell(11).value = 'Nominal'
  styleTableHeader(sideHeader, 7, 11, COLORS.ink)

  const maxLen = Math.max(sales.length, expenses.length, 1)
  let sideSalesTotal = 0
  let sideExpTotal = 0

  for (let i = 0; i < maxLen; i++) {
    const rNum = 13 + i
    const row = wsSum.getRow(rNum)
    row.height = 21

    const s = sales[i]
    if (s) {
      const isRev = s.status === 'reversed'
      if (!isRev) sideSalesTotal += Number(s.total) || 0
      row.getCell(1).value = i + 1
      row.getCell(2).value = s.tanggal
      row.getCell(3).value = formatSaleItems(s)
      row.getCell(4).value = Number(s.total) || 0
      row.getCell(5).value = isRev ? 'BATAL' : metodeLabel(s.metode)
      applyRowStyle(row, 1, 5, { zebra: i % 2 === 1, strike: isRev, bg: isRev ? COLORS.dangerSoft : null })
      row.getCell(1).alignment = { vertical: 'middle', horizontal: 'center' }
      row.getCell(2).alignment = { vertical: 'middle', horizontal: 'center' }
      row.getCell(3).alignment = { vertical: 'middle', horizontal: 'left', wrapText: true }
      row.getCell(4).alignment = { vertical: 'middle', horizontal: 'right' }
      row.getCell(4).numFmt = RP_FORMAT
      row.getCell(5).alignment = { vertical: 'middle', horizontal: 'center' }
    } else if (i === 0 && !sales.length) {
      row.getCell(1).value = ''
      row.getCell(3).value = 'Belum ada penjualan.'
      applyRowStyle(row, 1, 5)
      row.getCell(3).font = { name: 'Calibri', size: 10, italic: true, color: { argb: COLORS.muted } }
    }

    const e = expenses[i]
    if (e) {
      const isRev = e.status === 'reversed'
      if (!isRev) sideExpTotal += Number(e.nominal) || 0
      row.getCell(7).value = i + 1
      row.getCell(8).value = e.tanggal
      row.getCell(9).value = e.keterangan
      row.getCell(10).value = catLabel(e.kategori)
      row.getCell(11).value = Number(e.nominal) || 0
      applyRowStyle(row, 7, 11, { zebra: i % 2 === 1, strike: isRev, bg: isRev ? COLORS.dangerSoft : null })
      row.getCell(7).alignment = { vertical: 'middle', horizontal: 'center' }
      row.getCell(8).alignment = { vertical: 'middle', horizontal: 'center' }
      row.getCell(9).alignment = { vertical: 'middle', horizontal: 'left', wrapText: true }
      row.getCell(10).alignment = { vertical: 'middle', horizontal: 'left' }
      row.getCell(11).alignment = { vertical: 'middle', horizontal: 'right' }
      row.getCell(11).numFmt = RP_FORMAT
    } else if (i === 0 && !expenses.length) {
      row.getCell(7).value = ''
      row.getCell(9).value = 'Belum ada pengeluaran.'
      applyRowStyle(row, 7, 11)
      row.getCell(9).font = { name: 'Calibri', size: 10, italic: true, color: { argb: COLORS.muted } }
    }
  }

  // Side-by-side totals row
  const totRowNum = 13 + maxLen
  const totRow = wsSum.getRow(totRowNum)
  totRow.height = 24
  wsSum.mergeCells(`A${totRowNum}:C${totRowNum}`)
  totRow.getCell(1).value = 'Total Penjualan Aktif'
  totRow.getCell(4).value = sideSalesTotal
  totRow.getCell(4).numFmt = RP_FORMAT
  for (let c = 1; c <= 5; c++) {
    const cell = totRow.getCell(c)
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: COLORS.forest } }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.forestSoft } }
    cell.border = TOTAL_BORDER
  }
  totRow.getCell(1).alignment = { vertical: 'middle', horizontal: 'right' }
  totRow.getCell(4).alignment = { vertical: 'middle', horizontal: 'right' }

  wsSum.mergeCells(`G${totRowNum}:J${totRowNum}`)
  totRow.getCell(7).value = 'Total Pengeluaran Aktif'
  totRow.getCell(11).value = sideExpTotal
  totRow.getCell(11).numFmt = RP_FORMAT
  for (let c = 7; c <= 11; c++) {
    const cell = totRow.getCell(c)
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: COLORS.dangerText } }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.dangerSoft } }
    cell.border = TOTAL_BORDER
  }
  totRow.getCell(7).alignment = { vertical: 'middle', horizontal: 'right' }
  totRow.getCell(11).alignment = { vertical: 'middle', horizontal: 'right' }

  // =========================================================================
  // SHEET 2: Detail Penjualan
  // =========================================================================
  const wsSales = wb.addWorksheet('Detail Penjualan', {
    views: [{ state: 'frozen', ySplit: 4 }],
    pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
  })
  wsSales.columns = [
    { width: 6 },
    { width: 12 },
    { width: 8 },
    { width: 19 },
    { width: 42 },
    { width: 12 },
    { width: 14 },
    { width: 16 },
    { width: 11 },
    { width: 14 }
  ]
  styleBanner(wsSales, 'A1:J1', `DETAIL PENJUALAN (${periodTag})`, 'A2:J2', `Periode: ${periodLabel}`)
  wsSales.getRow(3).height = 8

  const sh = wsSales.getRow(4)
  sh.values = ['No', 'Tanggal', 'Jam', 'No. Nota', 'Barang / Resep', 'Metode', 'Diskon', 'Total', 'Status', 'Kasir']
  styleTableHeader(sh, 1, 10, COLORS.forest)

  let sDisk = 0
  let sTot = 0
  sales.forEach((s, idx) => {
    const isRev = s.status === 'reversed'
    if (!isRev) {
      sDisk += Number(s.diskonNominal) || 0
      sTot += Number(s.total) || 0
    }
    const row = wsSales.addRow([
      idx + 1,
      s.tanggal,
      s.waktu || '-',
      s.id,
      formatSaleItems(s),
      metodeLabel(s.metode),
      Number(s.diskonNominal) || 0,
      Number(s.total) || 0,
      saleStatusLabel(s),
      getActorName ? getActorName(s.dibuatOleh) : (s.dibuatOleh || '-')
    ])
    applyRowStyle(row, 1, 10, { zebra: idx % 2 === 1, strike: isRev, bg: isRev ? COLORS.dangerSoft : null })
    ;[1, 2, 3, 4, 6, 10].forEach((c) => { row.getCell(c).alignment = { vertical: 'middle', horizontal: 'center' } })
    ;[7, 8].forEach((c) => {
      row.getCell(c).alignment = { vertical: 'middle', horizontal: 'right' }
      row.getCell(c).numFmt = RP_FORMAT
    })
    applyStatusBadge(row.getCell(9), saleStatusLabel(s))
  })
  const stRow = wsSales.addRow(['', 'TOTAL AKTIF', '', '', '', '', sDisk, sTot, '', ''])
  wsSales.mergeCells(`B${stRow.number}:F${stRow.number}`)
  stRow.height = 24
  for (let c = 1; c <= 10; c++) {
    const cell = stRow.getCell(c)
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: COLORS.forest } }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.forestSoft } }
    cell.border = TOTAL_BORDER
  }
  stRow.getCell(2).alignment = { vertical: 'middle', horizontal: 'right' }
  ;[7, 8].forEach((c) => {
    stRow.getCell(c).alignment = { vertical: 'middle', horizontal: 'right' }
    stRow.getCell(c).numFmt = RP_FORMAT
  })

  // =========================================================================
  // SHEET 3: Detail Pengeluaran
  // =========================================================================
  const wsExp = wb.addWorksheet('Detail Pengeluaran', {
    views: [{ state: 'frozen', ySplit: 4 }],
    pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
  })
  wsExp.columns = [
    { width: 6 },
    { width: 12 },
    { width: 19 },
    { width: 18 },
    { width: 42 },
    { width: 16 },
    { width: 12 },
    { width: 15 }
  ]
  styleBanner(wsExp, 'A1:H1', `DETAIL PENGELUARAN (${periodTag})`, 'A2:H2', `Periode: ${periodLabel}`)
  wsExp.getRow(3).height = 8

  const eh = wsExp.getRow(4)
  eh.values = ['No', 'Tanggal', 'ID', 'Kategori', 'Keterangan', 'Nominal', 'Status', 'Dicatat Oleh']
  styleTableHeader(eh, 1, 8, COLORS.ink)

  let eTot = 0
  expenses.forEach((e, idx) => {
    const isRev = e.status === 'reversed'
    if (!isRev) eTot += Number(e.nominal) || 0
    const row = wsExp.addRow([
      idx + 1,
      e.tanggal,
      e.id,
      catLabel(e.kategori),
      e.keterangan,
      Number(e.nominal) || 0,
      isRev ? 'BATAL' : 'AKTIF',
      getActorName ? getActorName(e.dibuatOleh) : (e.dibuatOleh || '-')
    ])
    applyRowStyle(row, 1, 8, { zebra: idx % 2 === 1, strike: isRev, bg: isRev ? COLORS.dangerSoft : null })
    ;[1, 2, 3, 8].forEach((c) => { row.getCell(c).alignment = { vertical: 'middle', horizontal: 'center' } })
    row.getCell(6).alignment = { vertical: 'middle', horizontal: 'right' }
    row.getCell(6).numFmt = RP_FORMAT
    applyStatusBadge(row.getCell(7), isRev ? 'BATAL' : 'LUNAS')
    row.getCell(7).value = isRev ? 'BATAL' : 'AKTIF'
  })
  const etRow = wsExp.addRow(['', 'TOTAL PENGELUARAN AKTIF', '', '', '', eTot, '', ''])
  wsExp.mergeCells(`B${etRow.number}:E${etRow.number}`)
  etRow.height = 24
  for (let c = 1; c <= 8; c++) {
    const cell = etRow.getCell(c)
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: COLORS.dangerText } }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.dangerSoft } }
    cell.border = TOTAL_BORDER
  }
  etRow.getCell(2).alignment = { vertical: 'middle', horizontal: 'right' }
  etRow.getCell(6).alignment = { vertical: 'middle', horizontal: 'right' }
  etRow.getCell(6).numFmt = RP_FORMAT

  return wb
}

export async function exportSalesExcel(params) {
  const wb = buildSalesWorkbook(params)
  await downloadWorkbook(wb, `Penjualan-Apotek-${params.date}.xlsx`)
}

export async function exportReportExcel(params) {
  const wb = buildReportWorkbook(params)
  const suffix = params.period === 'harian' ? params.activeDate : params.activeMonth
  await downloadWorkbook(wb, `Laporan-Apotek-${suffix}.xlsx`)
}
