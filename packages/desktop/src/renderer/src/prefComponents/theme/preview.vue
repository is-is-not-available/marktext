<template>
  <span
    class="theme-preview"
    :style="themePreviewStyle(name, custom)"
    aria-hidden="true"
  >
    <strong>Aa</strong>
    <span><span class="preview-link">Markdown</span> · Aa</span>
    <code>**Aa**</code>
  </span>
</template>

<script setup lang="ts">
import { themePreviewStyle } from './previews'
import { ref, watch } from 'vue'
import { isImportedTheme } from 'common/theme'
import { readThemeFile } from '@/util/themeFiles'

const props = defineProps<{ name: string }>()
const custom = ref('')
watch(() => props.name, async name => {
  custom.value = ''
  if (isImportedTheme(name)) {
    const css = await readThemeFile(name, 'imported')
    if (name === props.name) custom.value = css
  }
}, { immediate: true })
</script>

<style scoped>
.theme-preview {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 14px 18px;
  border-radius: 5px;
  font-size: 13px;
  text-align: left;
  min-width: 0;
}
.theme-preview strong {
  font-size: 24px;
  color: var(--preview-heading);
}
.preview-link { color: var(--preview-link); }
.theme-preview code {
  color: var(--preview-inline);
  background: var(--preview-code);
  padding: 2px 6px;
  border-radius: 3px;
}
</style>
