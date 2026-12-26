import test from 'node:test'
import assert from 'node:assert/strict'
import { getCatalogPageSize, paginateItems } from './pagination.js'

test('getCatalogPageSize enforces 2 rows per viewport for resep and obat', () => {
  // Mobile (<640px): 2 cols x 2 rows = 4
  assert.equal(getCatalogPageSize(360, 'resep'), 4)
  assert.equal(getCatalogPageSize(360, 'obat'), 4)

  // Tablet (640px..1023px): 3 cols x 2 rows = 6
  assert.equal(getCatalogPageSize(768, 'resep'), 6)
  assert.equal(getCatalogPageSize(768, 'obat'), 6)

  // Desktop (1024px..1279px): 4 cols x 2 rows = 8
  assert.equal(getCatalogPageSize(1024, 'resep'), 8)
  assert.equal(getCatalogPageSize(1024, 'obat'), 8)

  // Wide Desktop (>=1280px): resep 4 cols x 2 = 8, obat 5 cols x 2 = 10
  assert.equal(getCatalogPageSize(1440, 'resep'), 8)
  assert.equal(getCatalogPageSize(1440, 'obat'), 10)
})

test('paginateItems hides pagination when items fit within 2 rows', () => {
  const list = Array.from({ length: 6 }, (_, i) => ({ id: i + 1 }))
  const res = paginateItems(list, 1, 8)
  assert.equal(res.totalPages, 1)
  assert.equal(res.hasPagination, false)
  assert.equal(res.hasPrev, false)
  assert.equal(res.hasNext, false)
  assert.equal(res.items.length, 6)
  assert.equal(res.startItem, 1)
  assert.equal(res.endItem, 6)
})

test('paginateItems slices pages accurately and clamps out-of-range page on resize or filter', () => {
  const list = Array.from({ length: 19 }, (_, i) => ({ id: i + 1 }))

  const p1 = paginateItems(list, 1, 8)
  assert.equal(p1.page, 1)
  assert.equal(p1.totalPages, 3)
  assert.equal(p1.hasPagination, true)
  assert.equal(p1.hasPrev, false)
  assert.equal(p1.hasNext, true)
  assert.deepEqual(p1.items.map(x => x.id), [1, 2, 3, 4, 5, 6, 7, 8])

  const p3 = paginateItems(list, 3, 8)
  assert.equal(p3.page, 3)
  assert.equal(p3.hasPrev, true)
  assert.equal(p3.hasNext, false)
  assert.deepEqual(p3.items.map(x => x.id), [17, 18, 19])
  assert.equal(p3.startItem, 17)
  assert.equal(p3.endItem, 19)

  // Viewport widens to 10/page -> totalPages drops to 2; page 3 clamps cleanly to 2
  const clamped = paginateItems(list, 3, 10)
  assert.equal(clamped.page, 2)
  assert.equal(clamped.totalPages, 2)
  assert.deepEqual(clamped.items.map(x => x.id), [11, 12, 13, 14, 15, 16, 17, 18, 19])
})

test('paginateItems handles empty list safely', () => {
  const res = paginateItems([], 2, 4)
  assert.equal(res.page, 1)
  assert.equal(res.totalPages, 1)
  assert.equal(res.hasPagination, false)
  assert.equal(res.items.length, 0)
  assert.equal(res.startItem, 0)
  assert.equal(res.endItem, 0)
})
