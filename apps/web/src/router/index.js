import { createRouter, createWebHashHistory } from 'vue-router'
import KasirView from '@/views/KasirView.vue'
import StokView from '@/views/StokView.vue'
import PengeluaranView from '@/views/PengeluaranView.vue'
import LaporanView from '@/views/LaporanView.vue'
import AuditView from '@/views/AuditView.vue'
import TutorialView from '@/views/TutorialView.vue'

const routes = [
  { path: '/', redirect: '/kasir' },
  { path: '/kasir', name: 'kasir', component: KasirView, meta: { title: 'Kasir' } },
  { path: '/stok', name: 'stok', component: StokView, meta: { title: 'Stok Barang' } },
  { path: '/pengeluaran', name: 'pengeluaran', component: PengeluaranView, meta: { title: 'Pengeluaran' } },
  { path: '/laporan', name: 'laporan', component: LaporanView, meta: { title: 'Rekap & Laporan' } },
  { path: '/audit', name: 'audit', component: AuditView, meta: { title: 'Audit Log' } },
  { path: '/tutorial', name: 'tutorial', component: TutorialView, meta: { title: 'Tutorial Video' } }
]

export default createRouter({
  history: createWebHashHistory(),
  routes
})
