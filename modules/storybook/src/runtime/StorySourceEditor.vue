<script setup lang="ts">
import { basicSetup, EditorView } from 'codemirror'
import { vue as vueLanguage } from '@codemirror/lang-vue'
import { javascript } from '@codemirror/lang-javascript'
import { css } from '@codemirror/lang-css'
import { json } from '@codemirror/lang-json'
import { autocompletion } from '@codemirror/autocomplete'
import { isolateHistory } from '@codemirror/commands'
import { lintGutter, setDiagnostics, type Diagnostic } from '@codemirror/lint'
import { hoverTooltip } from '@codemirror/view'
import type { StoryEditorQuery, StoryIssue, StoryRange, StoryResponse } from './storyLanguageTypes'

const source = defineModel<string>({ required: true })
const props = defineProps<{
  file: string
  issues: StoryIssue[]
  jumpTo?: StoryRange
  language: (request: StoryEditorQuery) => Promise<StoryResponse>
}>()
const emit = defineEmits<{ apply: [], format: [] }>()
const container = ref<HTMLElement>()
let editor: EditorView | undefined

function highlightIssues() {
  if (!editor) return
  const diagnostics: Diagnostic[] = []
  const max = editor.state.doc.length
  for (const issue of props.issues) {
    if (!issue.range) continue
    const from = Math.max(0, Math.min(max, issue.range.from))
    const to = Math.max(from, Math.min(max, issue.range.to))
    diagnostics.push({ from, to, message: issue.message, severity: 'error', source: issue.code ? `${issue.kind} ${issue.code}` : issue.kind })
  }
  editor.dispatch(setDiagnostics(editor.state, diagnostics))
}

function reveal(range: StoryRange | undefined) {
  if (!editor || !range) return
  const from = Math.min(range.from, editor.state.doc.length)
  const to = Math.max(from, Math.min(range.to, editor.state.doc.length))
  editor.dispatch({ selection: { anchor: from, head: to }, effects: EditorView.scrollIntoView(from, { y: 'center' }) })
  editor.focus()
}

function languageSupport(file: string) {
  if (file.endsWith('.vue')) return vueLanguage()
  if (file.endsWith('.css')) return css()
  if (file.endsWith('.json')) return json()
  return javascript({ typescript: file.endsWith('.ts') })
}

onMounted(() => {
  editor = new EditorView({
    parent: container.value,
    doc: source.value,
    extensions: [
      EditorView.domEventHandlers({
        keydown(event, view) {
          if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
            emit('apply')
            return true
          }
          if (event.shiftKey && event.altKey && event.code === 'KeyF') {
            emit('format')
            return true
          }
          if (
            view.hasFocus && (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey
            && !event.isComposing && event.key.toLowerCase() === 's'
          ) {
            if (!event.repeat) emit('format')
            return true
          }
          return false
        },
      }),
      basicSetup,
      languageSupport(props.file),
      lintGutter(),
      hoverTooltip(async (view, position) => {
        const document = view.state.doc
        try {
          const result = await props.language({ kind: 'hover', file: props.file, source: document.toString(), position })
          if (result.kind !== 'hover' || view.state.doc !== document) return null
          return {
            pos: result.range.from,
            end: result.range.to,
            above: true,
            create() {
              const dom = window.document.createElement('pre')
              dom.className = 'story-type-tooltip'
              dom.textContent = result.text
              return { dom }
            },
          }
        } catch {
          return null
        }
      }),
      autocompletion({
        override: [async (context) => {
          const word = context.matchBefore(/[$\p{ID_Continue}]*/u)
          const from = word?.from ?? context.pos
          if (!context.explicit && from === context.pos && context.state.sliceDoc(Math.max(0, from - 1), from) !== '.') return null
          try {
            const result = await props.language({ kind: 'complete', file: props.file, source: context.state.doc.toString(), position: context.pos })
            if (context.aborted || result.kind !== 'complete' || !result.suggestions.length) return null
            return { from, options: result.suggestions }
          } catch {
            return null
          }
        }],
      }),
      EditorView.contentAttributes.of({
        'aria-label': `${props.file.slice(1)} 原始碼`,
        'aria-keyshortcuts': 'Control+S Meta+S',
        spellcheck: 'false',
      }),
      EditorView.updateListener.of((update) => {
        if (!update.docChanged) return
        const text = update.state.doc.toString()
        if (text !== source.value) source.value = text
      }),
    ],
  })
  highlightIssues()
  reveal(props.jumpTo)
})

watch(() => props.issues, highlightIssues, { flush: 'post' })
watch(() => props.jumpTo, reveal, { flush: 'post' })

watch(source, (text) => {
  if (!editor || editor.state.doc.toString() === text) return
  editor.dispatch({
    changes: { from: 0, to: editor.state.doc.length, insert: text },
    annotations: isolateHistory.of('full'),
  })
})

onBeforeUnmount(() => editor?.destroy())
</script>

<template>
  <div ref="container" class="source-editor" />
</template>

<style scoped>
.source-editor {
  display: grid;
  grid-template-rows: minmax(0, 1fr);
  flex: 1;
  min-width: 0;
  min-height: 0;
  border: 1px solid #dce3ee;
  border-radius: 8px;
  overflow: hidden;
  font-size: 0.875rem;
}

.source-editor :deep(.cm-editor) {
  min-height: 0;
}

.source-editor :deep(.cm-scroller) {
  overflow: auto;
  font-family: ui-monospace, monospace;
}

:global(.story-type-tooltip) {
  max-width: min(70ch, 75vw);
  margin: 0;
  padding: 8px;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
</style>
