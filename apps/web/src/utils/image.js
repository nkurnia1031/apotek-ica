// Client-side image compression for user-uploaded product photos (<40KB for localStorage)
// and clean offline SVG fallback thumbnails per dosage form (sediaan).

const MAX_DATA_URL_BYTES = 40 * 1024

export function compressImageFile(file, { maxDim = 320, quality = 0.72, maxBytes = MAX_DATA_URL_BYTES } = {}) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type || !file.type.startsWith('image/')) {
      reject(new Error('File harus berupa gambar (JPG, PNG, WebP).'))
      return
    }
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Format gambar tidak dapat diproses.'))
      img.onload = () => {
        const encode = (dim, q) => {
          const scale = Math.min(1, dim / Math.max(img.width || 1, img.height || 1))
          const w = Math.max(1, Math.round(img.width * scale))
          const h = Math.max(1, Math.round(img.height * scale))
          const canvas = document.createElement('canvas')
          canvas.width = w
          canvas.height = h
          const ctx = canvas.getContext('2d')
          ctx.fillStyle = '#FFFFFF'
          ctx.fillRect(0, 0, w, h)
          ctx.drawImage(img, 0, 0, w, h)

          let url = ''
          try {
            url = canvas.toDataURL('image/webp', q)
          } catch {}
          if (!url || !url.startsWith('data:image/webp')) {
            url = canvas.toDataURL('image/jpeg', q)
          }
          return url
        }

        let currentDim = maxDim
        let currentQuality = quality
        let dataUrl = encode(currentDim, currentQuality)

        // Step down quality then dimensions if encoded data URL exceeds budget
        while (dataUrl.length > maxBytes && (currentQuality > 0.35 || currentDim > 160)) {
          if (currentQuality > 0.35) {
            currentQuality = Math.max(0.35, Number((currentQuality - 0.12).toFixed(2)))
          } else {
            currentDim = Math.max(160, Math.round(currentDim * 0.75))
          }
          dataUrl = encode(currentDim, currentQuality)
        }

        if (dataUrl.length > maxBytes) {
          reject(new Error('Ukuran foto masih terlalu besar (>40 KB). Gunakan gambar lebih kecil atau URL.'))
          return
        }
        resolve(dataUrl)
      }
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  })
}

export function getFallbackProductSvg(sediaan = 'STRIP', kode = 'SKU') {
  const form = String(sediaan || 'STRIP').toUpperCase()
  let glyph = `
    <rect x="28" y="34" width="64" height="52" rx="6" fill="#FFFFFF" stroke="#14533C" stroke-width="2.5"/>
    <circle cx="46" cy="50" r="6" fill="#E3EFE9" stroke="#14533C" stroke-width="2"/>
    <circle cx="74" cy="50" r="6" fill="#E3EFE9" stroke="#14533C" stroke-width="2"/>
    <circle cx="46" cy="70" r="6" fill="#E3EFE9" stroke="#14533C" stroke-width="2"/>
    <circle cx="74" cy="70" r="6" fill="#E3EFE9" stroke="#14533C" stroke-width="2"/>
  `
  if (form === 'BOTOL' || form === 'SIRUP') {
    glyph = `
      <rect x="49" y="24" width="22" height="10" rx="2" fill="#14533C"/>
      <path d="M44 38h32l4 10v40a6 6 0 0 1-6 6H46a6 6 0 0 1-6-6V48l4-10Z" fill="#FFFFFF" stroke="#14533C" stroke-width="2.5"/>
      <rect x="46" y="56" width="28" height="20" rx="2" fill="#E3EFE9"/>
      <path d="M60 61v10M55 66h10" stroke="#14533C" stroke-width="2.2" stroke-linecap="round"/>
    `
  } else if (form === 'CREAM' || form === 'SALEP') {
    glyph = `
      <path d="M36 44l44-10 8 18-44 26-8-34Z" fill="#FFFFFF" stroke="#14533C" stroke-width="2.5" stroke-linejoin="round"/>
      <rect x="26" y="64" width="14" height="10" rx="2" transform="rotate(-24 26 64)" fill="#14533C"/>
      <path d="M52 50l18-5" stroke="#14533C" stroke-width="2" stroke-linecap="round"/>
    `
  } else if (form === 'PIECES') {
    glyph = `
      <rect x="28" y="36" width="64" height="48" rx="6" fill="#FFFFFF" stroke="#14533C" stroke-width="2.5"/>
      <path d="M42 54h36M42 64h24" stroke="#14533C" stroke-width="2.5" stroke-linecap="round"/>
      <rect x="46" y="26" width="28" height="10" rx="3" fill="#E3EFE9" stroke="#14533C" stroke-width="2"/>
    `
  }
  const safeKode = String(kode || 'SKU').replace(/[^A-Z0-9-]/gi, '').slice(0, 8)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#F6F4EF"/>${glyph}<text x="60" y="108" text-anchor="middle" font-family="monospace" font-size="10" font-weight="700" fill="#5A665F">${safeKode}</text></svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

export function handleProductImgError(event, item = {}) {
  const img = event?.target
  if (!img) return
  const currentSrc = img.getAttribute('src') || ''
  if (currentSrc.startsWith('data:image/svg+xml')) return
  img.src = getFallbackProductSvg(item.sediaan, item.kode)
}
