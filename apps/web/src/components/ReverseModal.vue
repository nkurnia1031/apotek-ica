<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  placeholder: { type: String, default: 'Salah input / koreksi...' }
})

const emit = defineEmits(['close', 'confirm'])
const reason = ref('')

watch(() => props.open, (isOpen) => {
  if (isOpen) reason.value = ''
})

function handleConfirm() {
  emit('confirm', reason.value.trim())
}
</script>

<template>
  <div v-if="open" class="fixed inset-0 z-[60] bg-ink/40 flex items-center justify-center p-4" @click.self="emit('close')">
    <div class="panel max-w-md w-full p-4 space-y-3">
      <h3 class="text-sm font-bold">{{ title }}</h3>
      <p v-if="description" class="text-xs text-muted">{{ description }}</p>
      <div>
        <label class="label">Alasan (Wajib)</label>
        <textarea v-model="reason" rows="3" class="field text-xs" :placeholder="placeholder"></textarea>
      </div>
      <div class="flex justify-end gap-2">
        <button type="button" @click="emit('close')" class="btn-ghost">Batal</button>
        <button type="button" @click="handleConfirm" class="btn-danger-solid">Konfirmasi</button>
      </div>
    </div>
  </div>
</template>
