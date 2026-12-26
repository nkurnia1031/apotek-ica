const ROWS_PER_PAGE = 2

/**
 * Returns max items per page so each catalog section renders at most 2 rows
 * matching the responsive Tailwind grid column counts in KasirView.
 *
 * - Resep / Racikan: grid-cols-2 sm:grid-cols-3 lg:grid-cols-4
 * - Katalog Obat:    grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5
 */
export function getCatalogPageSize(viewportWidth, kind = 'obat') {
  const width = Number(viewportWidth) || 0
  let cols = 2
  if (width >= 1280 && kind === 'obat') {
    cols = 5
  } else if (width >= 1024) {
    cols = 4
  } else if (width >= 640) {
    cols = 3
  }
  return cols * ROWS_PER_PAGE
}

/**
 * Pure pagination slicer with safe page clamping.
 */
export function paginateItems(items, page = 1, pageSize = 8) {
  const list = Array.isArray(items) ? items : []
  const size = Math.max(1, Number(pageSize) || 1)
  const totalItems = list.length
  const totalPages = Math.max(1, Math.ceil(totalItems / size))
  const clampedPage = Math.min(Math.max(1, Math.floor(Number(page) || 1)), totalPages)
  const startIdx = (clampedPage - 1) * size
  const sliced = list.slice(startIdx, startIdx + size)

  return {
    items: sliced,
    page: clampedPage,
    pageSize: size,
    totalItems,
    totalPages,
    hasPagination: totalPages > 1,
    hasPrev: clampedPage > 1,
    hasNext: clampedPage < totalPages,
    startItem: totalItems === 0 ? 0 : startIdx + 1,
    endItem: startIdx + sliced.length,
  }
}
