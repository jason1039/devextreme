<script setup lang="ts">
const route = useRoute()
const state = ref<'idle' | 'open' | 'closed'>('idle')
const launcher = ref<HTMLButtonElement>()
const minimize = ref<HTMLButtonElement>()
const panelId = useId()
const titleId = `${panelId}-title`

async function openChat() {
  state.value = 'open'
  await nextTick()
  minimize.value?.focus()
}

async function minimizeChat() {
  state.value = 'closed'
  await nextTick()
  launcher.value?.focus()
}

watch(() => route.path, (path: string) => {
  if (path === '/chatgpt' || path === '/chatgpt/') void openChat()
}, { immediate: true })
</script>

<template>
  <div class="chat-widget">
    <button v-show="state !== 'open'" ref="launcher" type="button" class="chat-launcher"
      aria-label="開啟 ChatGPT" :aria-controls="panelId" :aria-expanded="state === 'open'" @click="openChat">
      <span class="chat-icon" aria-hidden="true" />
      ChatGPT
    </button>

    <section v-show="state === 'open'" :id="panelId" class="chat-panel" role="dialog"
      :aria-labelledby="titleId" @keydown.esc.stop.prevent="minimizeChat">
      <header class="chat-panel-header">
        <h2 :id="titleId">ChatGPT</h2>
        <button ref="minimize" type="button" class="chat-minimize" aria-label="縮小 ChatGPT" @click="minimizeChat">
          <span aria-hidden="true" />
        </button>
      </header>
      <div class="chat-panel-body">
        <LazyChatGptConversation v-if="state !== 'idle'" />
      </div>
    </section>
  </div>
</template>

<style scoped>
.chat-widget {
  position: fixed;
  z-index: 1000;
  inset-inline-end: max(12px, env(safe-area-inset-right));
  inset-block-end: max(12px, env(safe-area-inset-bottom));
  color: #172235;
  font-family: system-ui, sans-serif;
}

.chat-launcher {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 48px;
  padding: 0 18px;
  border: 1px solid #244dc5;
  border-radius: 999px;
  background: #244dc5;
  color: #fff;
  box-shadow: 0 4px 14px #17223526;
  font: inherit;
  font-weight: 650;
  cursor: pointer;
}

.chat-launcher:hover { background: #1a3d9f; }

.chat-icon {
  position: relative;
  width: 16px;
  height: 12px;
  border: 1.5px solid currentColor;
  border-radius: 5px;
}

.chat-icon::after {
  position: absolute;
  inset: auto auto -3px 3px;
  width: 4px;
  height: 4px;
  border-bottom: 1.5px solid currentColor;
  border-left: 1.5px solid currentColor;
  background: #244dc5;
  content: '';
  transform: skewY(-35deg);
}

.chat-launcher:hover .chat-icon::after { background: #1a3d9f; }

.chat-panel {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  width: min(30rem, calc(100vw - 24px));
  max-height: min(42rem, calc(70dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom)));
  overflow: hidden;
  border: 1px solid #dce3ee;
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 12px 36px #1722352b;
}

.chat-panel-header {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 10px 8px 16px;
  border-bottom: 1px solid #dce3ee;
  background: #f4f7fd;
}

.chat-panel-header h2 { margin: 0; font-size: 1rem; }

.chat-minimize {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: inherit;
  cursor: pointer;
}

.chat-minimize:hover { background: #e7eefc; }
.chat-minimize span { width: 14px; border-top: 2px solid currentColor; }

.chat-launcher:focus-visible, .chat-minimize:focus-visible {
  outline: 2px solid #244dc5;
  outline-offset: 2px;
}

.chat-panel-body {
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
}
</style>
