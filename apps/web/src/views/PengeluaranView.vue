<script setup>
import { ref, computed, watch } from 'vue'
import { useApotekStore } from '@/stores/apotek'
import { formatRp, catLabel } from '@/utils/format'

const store = useApotekStore()
const form = ref({ tanggal: store.activeDate, keterangan: '', nominal: '', kategori: 'belanja_sales' })
const catFilter = ref('all')
const revTarget = ref(null)
const revReason = ref('')

watch(() => store.activeDate, (d) => { form.value.tanggal = d })

const filtered = computed(() =>
  store.dailyExpenses.filter(e => catFilter.value === 'all' || e.kategori === catFilter.value)
)

function submit() {
  if (!form.value.keterangan.trim()) return store.notify('Isi keterangan', 'error')
  if (!form.value.nominal || Number(form.value.nominal) <= 0) return store.notify('Nominal > 0', 'error')
  store.addExpense(form.value)
  form.value.keterangan = ''
  form.value.nominal = ''
}

function confirmReverse() {
  if (!revReason.value.trim()) return store.notify('Isi alasan batal', 'error')
  store.reverseExpense(revTarget.value.id, revReason.value.trim())
  revTarget.value = null
  revReason.value = ''
}
</script>

<template>
  <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
    <div class="lg:col-span-4 panel p-4 space-y-3">
      <h2 class="text-xs font-bold uppercase tracking-wider">Input Pengeluaran</h2>
      <div><label class="label">Tanggal</label><input v-model="form.tanggal" type="date" class="field font-mono text-xs" /></div>
      <div><label class="label">Keterangan</label><input v-model="form.keterangan" class="field text-xs" placeholder="Sales Madu Enak, Bensin..." /></div>
      <div><label class="label">Nominal (Rp)</label><input v-model="form.nominal" type="number" min="0" step="500" class="field font-mono text-xs" /></div>
      <div>
        <label class="label">Kategori</label>
        <select v-model="form.kategori" class="field text-xs">
          <option value="belanja_sales">Belanja / Sales</option>
          <option value="operasional">Operasional</option>
          <option value="makan">Makan</option>
          <option value="modal_investor">Investor / Modal</option>
          <option value="lainnya">Lainnya</option>
        </select>
      </div>
      <button @click="submit" class="btn-primary w-full py-2">Simpan</button>
    </div>

    <div class="lg:col-span-8 panel overflow-hidden">
      <div class="px-3 py-2.5 border-b border-line bg-paper/50 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span class="text-xs font-bold uppercase tracking-wider">Daftar {{ store.activeDate }}</span>
          <span class="ml-2 font-mono text-xs text-danger font-semibold">{{ formatRp(store.dailySummary.totalPengeluaran) }}</span>
        </div>
        <select v-model="catFilter" class="field w-auto py-1 text-xs">
          <option value="all">Semua</option>
          <option value="belanja_sales">Belanja / Sales</option>
          <option value="operasional">Operasional</option>
          <option value="makan">Makan</option>
          <option value="modal_investor">Investor / Modal</option>
          <option value="lainnya">Lainnya</option>
        </select>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr>
              <th class="th">Keterangan</th>
              <th class="th">Kategori</th>
              <th class="th text-right">Nominal</th>
              <th class="th">Status</th>
              <th class="th text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!filtered.length"><td colspan="5" class="td text-center text-xs text-muted py-6">Kosong.</td></tr>
            <tr v-for="e in filtered" :key="e.id" :class="e.status === 'reversed' ? 'bg-danger-soft/50 text-muted' : 'hover:bg-paper/40'">
              <td class="td">
                <div class="text-sm font-medium" :class="e.status === 'reversed' ? 'line-through' : ''">{{ e.keterangan }}</div>
                <div class="font-mono text-[10px] text-muted">{{ e.dibuatOleh }}<span v-if="e.reversalReason"> · Batal: {{ e.reversalReason }}</span></div>
              </td>
              <td class="td text-xs text-muted">{{ catLabel(e.kategori) }}</td>
              <td class="td text-right font-mono text-xs font-semibold tabular-nums" :class="e.status === 'reversed' ? 'line-through' : ''">{{ formatRp(e.nominal) }}</td>
              <td class="td font-mono text-[10px] font-semibold uppercase">
                <span v-if="e.status === 'active'" class="text-apotek">AKTIF</span>
                <span v-else class="text-danger">BATAL</span>
              </td>
              <td class="td text-right">
                <button v-if="e.status === 'active'" @click="revTarget = e" class="btn-danger py-0.5 px-2 text-[11px]">Reverse</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-if="revTarget" class="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4" @click.self="revTarget = null">
      <div class="panel max-w-sm w-full p-4 space-y-3">
        <h3 class="text-sm font-bold">Reverse "{{ revTarget.keterangan }}"</h3>
        <div><label class="label">Alasan (Wajib)</label><textarea v-model="revReason" rows="2" class="field text-xs"></textarea></div>
        <div class="flex justify-end gap-2">
          <button @click="revTarget = null" class="btn-ghost">Batal</button>
          <button @click="confirmReverse" class="btn-danger-solid">Konfirmasi</button>
        </div>
      </div>
    </div>
  </div>
</template>
