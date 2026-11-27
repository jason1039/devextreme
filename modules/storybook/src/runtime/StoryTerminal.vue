<script setup lang="ts">
import { errorMessage } from './storyLanguageTypes'
import type { StoryProject } from './storyProject'
import { createStoryCommandRunner, type StoryCommand, type StoryCommandResult } from './storyTerminalCommands'

const props = defineProps<{
  open: boolean
  storyName: string
  activeFile: string
  project: StoryProject
  commands: readonly StoryCommand[]
  applyResult: (original: StoryProject, result: StoryCommandResult) => void
}>()
const emit = defineEmits<{ close: [] }>()

type Line = { kind: 'command' | 'output' | 'error', text: string }

const input = ref('')
const inputElement = ref<HTMLInputElement>()
const log = ref<HTMLElement>()
const lines = ref<Line[]>([])
const execution = shallowRef<AbortController>()
const run = computed(() => createStoryCommandRunner(props.commands))
const history: string[] = []
let historyIndex = 0
let inputDraft = ''

function scrollOutput() {
  if (log.value) log.value.scrollTop = log.value.scrollHeight
}

function browseHistory(direction: -1 | 1) {
  if (!history.length) return
  if (historyIndex === history.length) inputDraft = input.value
  historyIndex = Math.min(history.length, Math.max(0, historyIndex + direction))
  input.value = history[historyIndex] ?? inputDraft
}

async function submit() {
  const line = input.value
  if (!line.trim() || execution.value) return

  const controller = new AbortController()
  execution.value = controller
  history.push(line)
  historyIndex = history.length
  inputDraft = ''
  input.value = ''
  lines.value.push({ kind: 'command', text: line })

  let movedFocus = false
  try {
    const original = props.project
    const { entry, files, folders } = original
    const result = await run.value(line, {
      storyName: props.storyName,
      activeFile: props.activeFile,
      project: { entry, files: { ...files }, folders: [...folders] },
      signal: controller.signal,
      write(text, kind = 'output') {
        if (execution.value === controller && !controller.signal.aborted) lines.value.push({ kind, text })
      },
    })
    if (result && !controller.signal.aborted) {
      props.applyResult(original, result)
      movedFocus = !!result.navigation
    }
  } catch (cause) {
    if (!controller.signal.aborted) lines.value.push({ kind: 'error', text: errorMessage(cause) })
  } finally {
    execution.value = undefined
    if (props.open && !controller.signal.aborted && !movedFocus) {
      await nextTick()
      inputElement.value?.focus({ preventScroll: true })
    }
  }
}

watch(() => props.open, async (open) => {
  if (!open) return
  await nextTick()
  if (!props.open) return
  scrollOutput()
  inputElement.value?.focus()
})

watch(() => lines.value.length, scrollOutput, { flush: 'post' })
onBeforeUnmount(() => execution.value?.abort())
</script>

<template>
  <section v-show="open" id="story-terminal" class="terminal" aria-labelledby="story-terminal-title" @keydown.esc.stop="emit('close')">
    <header>
      <h2 id="story-terminal-title">終端機</h2>
      <button type="button" @click="emit('close')">收合終端機</button>
    </header>

    <div ref="log" class="terminal-output" role="log" aria-label="指令輸出" tabindex="0">
      <p v-if="!lines.length && !commands.length" class="empty">目前尚未註冊指令。</p>
      <p v-for="(line, index) in lines" :key="index" :class="line.kind">
        <span v-if="line.kind === 'command'" aria-hidden="true">&gt; </span>{{ line.text }}
      </p>
    </div>

    <form class="terminal-input" @submit.prevent="submit">
      <span aria-hidden="true">&gt;</span>
      <input
        ref="inputElement"
        v-model="input"
        aria-label="指令"
        placeholder="輸入指令"
        autocomplete="off"
        spellcheck="false"
        :disabled="!!execution"
        @keydown.up.prevent="browseHistory(-1)"
        @keydown.down.prevent="browseHistory(1)"
      >
      <button type="submit" :disabled="!!execution || !input.trim()">{{ execution ? '執行中…' : '執行' }}</button>
    </form>
  </section>
</template>

<style scoped>
.terminal {
  display: grid;
  max-width: 1280px;
  margin: 14px auto 0;
  padding: 12px;
  gap: 8px;
  border: 1px solid #344257;
  border-radius: 10px;
  background: #172235;
  color: #e7edf6;
}

header,
.terminal-input {
  display: flex;
  align-items: center;
  gap: 8px;
}

header {
  justify-content: space-between;
}

h2 {
  margin: 0;
  font-size: 1.0625rem;
}

.terminal-output,
.terminal-input {
  font: 0.875rem/1.45 ui-monospace, monospace;
}

.terminal-output {
  min-height: 90px;
  max-height: 220px;
  overflow: auto;
  padding: 8px;
  background: #101827;
}

p {
  margin: 0;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

.empty {
  color: #a9b7cb;
}

.command {
  color: #afbfff;
}

.error {
  color: #ffc0b9;
}

button,
input {
  border: 1px solid #6b7d99;
  border-radius: 5px;
  padding: 5px 8px;
  background: #223148;
  color: inherit;
  font: inherit;
}

input {
  flex: 1;
  min-width: 0;
}

input::placeholder {
  color: #a9b7cb;
}

button {
  cursor: pointer;
}

button:disabled {
  cursor: default;
  opacity: 0.63;
}
</style>
