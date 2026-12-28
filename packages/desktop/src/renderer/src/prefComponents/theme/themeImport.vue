<template>
  <div class="theme-import">
    <input
      ref="input"
      type="file"
      accept=".css"
      multiple
      hidden
      @change="importFiles"
    >
    <button
      type="button"
      class="import-css"
      :disabled="busy"
      @click="input?.click()"
    >
      {{ t('preferences.theme.importCss') }}
    </button>
    <span
      v-if="error"
      role="alert"
    >{{ error }}</span>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePreferencesStore } from '@/store/preferences'
import { importThemeFile, type ThemeMode } from '@/util/themeFiles'

const props = defineProps<{ mode?: ThemeMode }>()
const emit = defineEmits<{ imported: [name: string] }>()
const { t } = useI18n()
const store = usePreferencesStore()
const input = ref<HTMLInputElement>()
const busy = ref(false)
const error = ref('')

const importFiles = async(): Promise<void> => {
  if (!input.value) return
  const files = Array.from(input.value.files ?? [])
  input.value.value = ''
  error.value = ''
  busy.value = true
  const imported: string[] = []
  const failed: string[] = []
  try {
    for (const file of files) {
      try {
        const name = await importThemeFile(file, props.mode ?? 'all')
        imported.push(name)
      } catch {
        failed.push(file.name)
      }
    }
    if (imported.length) {
      const names = new Set([...store.importedThemes, ...imported])
      store.SET_SINGLE_PREFERENCE({ type: 'importedThemes', value: [...names] })
    }
    if (failed.length) {
      error.value = t('preferences.theme.importFailed', { names: failed.join(', ') })
    } else if (imported.length) {
      emit('imported', imported[0])
    }
  } finally {
    busy.value = false
  }
}
</script>

<style scoped>
.theme-import {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 13px;
  overflow-wrap: anywhere;
}
.import-css {
  padding: 6px 12px;
  font: inherit;
  white-space: nowrap;
  cursor: pointer;
  border: 1px solid var(--editorColor10);
  border-radius: 5px;
  background: var(--editorBgColor);
  color: var(--editorColor);
}
.import-css:hover, .import-css:focus-visible { border-color: var(--themeColor); }
</style>
