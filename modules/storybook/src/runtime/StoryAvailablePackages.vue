<script setup lang="ts">
import { useClipboard } from '@vueuse/core'
import { computed, ref } from 'vue'
import { storybookImports } from '#build/storybook-runtime.mjs'

const details = ref<HTMLDetailsElement>()
const summary = ref<HTMLElement>()
const open = ref(false)
const query = ref('')
const { copy, copied, text } = useClipboard({ legacy: true })
const packages = [
  ...storybookImports.runtime.map(path => ({ path, typeOnly: false })),
  ...storybookImports.types.map(path => ({ path, typeOnly: true })),
]
const matches = computed(() => packages.filter(({ path }) => path.includes(query.value.toLowerCase())))

function close() {
  if (!details.value?.open) return
  details.value.open = false
  summary.value?.focus()
}
</script>

<template>
  <details ref="details" @toggle="open = details?.open ?? false" @keydown.esc="close">
    <summary ref="summary">可用套件</summary>
    <section v-if="open" class="packages" aria-label="可用套件清單">
      <p>在草稿中寫入所需的 <code>import</code>。型別專用路徑請用 <code>import type</code>。</p>
      <input v-model.trim="query" type="search" aria-label="搜尋可用套件" placeholder="搜尋套件路徑">
      <ul v-if="matches.length">
        <li v-for="{ path, typeOnly } in matches" :key="path">
          <div class="package-name">
            <code>{{ path }}</code>
            <small v-if="typeOnly">型別專用</small>
          </div>
          <button type="button" :aria-label="`複製 ${path} 的匯入路徑`" @click="copy(path)">
            {{ copied && text === path ? '已複製' : '複製路徑' }}
          </button>
        </li>
      </ul>
      <p v-else role="status">找不到符合的套件。</p>
    </section>
  </details>
</template>

<style scoped>
summary,
input,
button {
  border: 1px solid #aab7ca;
  border-radius: 6px;
  padding: 7px 10px;
  background: #fff;
  color: inherit;
  font: inherit;
}

summary,
button {
  cursor: pointer;
}

.packages {
  position: absolute;
  z-index: 2;
  inset-block-start: calc(100% + 8px);
  inset-inline-start: 0;
  box-sizing: border-box;
  display: grid;
  gap: 8px;
  width: min(32rem, 100%);
  padding: 12px;
  border: 1px solid #dce3ee;
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 8px 24px #17223524;
  font-size: 0.875rem;
}

p,
ul {
  margin: 0;
}

ul {
  max-height: min(21rem, 48vh);
  overflow-y: auto;
  padding: 0;
  list-style: none;
}

li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-block: 6px;
}

li + li {
  border-block-start: 1px solid #e5ebf4;
}

.package-name {
  display: grid;
  gap: 3px;
  min-width: 0;
  overflow-wrap: anywhere;
}

button {
  flex-shrink: 0;
}
</style>
