<script setup lang="ts">
import { defineAsyncComponent, type Component } from 'vue'
import { buildStory, loadStoryCompiler, loadStoryPreview, storyBuildIssues, validateStoryFiles, StoryBuildError, type StoryCompiler } from './compileStory'
import { createTemplateProject, type StorybookEntry } from './storyCatalog'
import { errorMessage, type StoryEditorQuery, type StoryIssue, type StoryRange } from './storyLanguageTypes'
import { replaceStoryFile, sameStoryProject, type StoryProject } from './storyProject'
import { useStoryLanguage } from './useStoryLanguage'
import StoryFileExplorer from './StoryFileExplorer.vue'
import StoryTerminal from './StoryTerminal.vue'
import { storyCommands, type StoryCommandResult } from './storyTerminalCommands'
import { useStoryFileExplorerWebMcp } from './useStoryFileExplorerWebMcp'
import { useStorySourceEditorWebMcp } from './useStorySourceEditorWebMcp'
import { useStoryWorkbenchWebMcp, type StoryApplyResult } from './useStoryWorkbenchWebMcp'

const StorySourceEditor = defineAsyncComponent(() => import('./StorySourceEditor.vue'))
const props = defineProps<{ entry: StorybookEntry }>()
const language = useStoryLanguage()
const templateId = ref(props.entry.templates[0].id)
const loadedTemplate = ref(templateId.value)
const project = shallowRef(createTemplateProject(props.entry.templates[0]))
const activeFile = ref(project.value.entry)
const drafts = new Map<string, { project: StoryProject, activeFile: string }>()
const compiler = shallowRef<StoryCompiler>()
const preview = shallowRef<Component>()
const appliedProject = shallowRef<StoryProject>()
const applying = ref(false)
const formatting = ref(false)
const checking = ref(false)
const live = shallowRef<{ project: StoryProject, issues: StoryIssue[] }>()
const failure = shallowRef<{ project: StoryProject, action: 'apply' | 'format', issues: StoryIssue[] }>()
const renderError = shallowRef<StoryIssue>()
const jumpTo = shallowRef<StoryRange>()
const explorerOpen = ref(true)
const terminalOpen = ref(false)
const terminalButton = ref<HTMLButtonElement>()
const fileExplorer = ref<InstanceType<typeof StoryFileExplorer>>()
let workbenchDisposed = false
let terminalReturnFocus: HTMLElement | undefined

const source = computed({
  get: () => project.value.files[activeFile.value] ?? '',
  set: (source: string) => {
    project.value = replaceStoryFile(project.value, activeFile.value, source)
  },
})
const currentFailure = computed(() => failure.value?.project === project.value ? failure.value : undefined)
const issues = computed(() => {
  if (currentFailure.value) return currentFailure.value.issues
  return live.value?.project === project.value ? live.value.issues : []
})
const fileIssues = computed(() => issues.value.filter(issue => issue.file === activeFile.value))
const isApplied = computed(() => appliedProject.value && sameStoryProject(appliedProject.value, project.value))

function openFile(file: string) {
  jumpTo.value = undefined
  activeFile.value = file
}

async function closeTerminal() {
  terminalOpen.value = false
  const previousFocus = terminalReturnFocus
  terminalReturnFocus = undefined
  await nextTick()
  if (terminalOpen.value) return
  previousFocus?.focus()
  if (!previousFocus || document.activeElement !== previousFocus) terminalButton.value?.focus()
}

function toggleTerminal() {
  if (terminalOpen.value) {
    void closeTerminal()
    return
  }
  const focused = document.activeElement
  terminalReturnFocus = focused instanceof HTMLElement && focused !== document.body ? focused : undefined
  terminalOpen.value = true
}

function handleWorkbenchKeydown(event: KeyboardEvent) {
  if (event.code !== 'Backquote' || !event.ctrlKey || event.altKey || event.shiftKey || event.metaKey || event.isComposing) return
  event.preventDefault()
  if (!event.repeat) toggleTerminal()
}

function updateProject(next: StoryProject, file = activeFile.value) {
  project.value = next
  openFile(Object.hasOwn(next.files, file) ? file : next.entry)
}

function applyTerminalResult(original: StoryProject, result: StoryCommandResult) {
  if (project.value !== original) throw new Error('執行期間草稿已變更，請重新輸入指令。')
  if (result.project) updateProject(result.project)
  const { navigation } = result
  if (navigation?.kind === 'folder') {
    explorerOpen.value = true
    void fileExplorer.value?.revealFolder(navigation.path)
  } else if (navigation?.kind === 'file') {
    const text = project.value.files[navigation.path]
    if (text === undefined) throw new Error(`找不到檔案「${navigation.path}」。`)
    const lines = text.split(/\r\n?|\n/)
    const line = Math.max(1, Math.min(navigation.line, lines.length))
    const length = lines[line - 1]?.length ?? 0
    const offset = lines.slice(0, line - 1).reduce((size, content) => size + content.length + 1, 0)
    const position = offset + Math.max(0, Math.min(length, navigation.column - 1))
    openFile(navigation.path)
    jumpTo.value = { from: position, to: position }
  }
}

function loadTemplate() {
  const template = props.entry.templates.find(item => item.id === templateId.value)
  if (!template || template.id === loadedTemplate.value) return

  const previous = drafts.get(template.id)
  const next = previous?.project ?? createTemplateProject(template)
  drafts.set(loadedTemplate.value, { project: project.value, activeFile: activeFile.value })
  loadedTemplate.value = template.id
  failure.value = undefined
  updateProject(next, previous?.activeFile ?? next.entry)
}

function issueLabel(issue: StoryIssue) {
  const title = issue.code === undefined ? issue.kind : issue.kind === 'TypeScript' ? `TS${issue.code}` : `${issue.kind} ${issue.code}`
  if (!issue.file) return title
  const label = `${issue.file.slice(1)} · ${title}`
  if (!issue.range) return label
  const lines = (project.value.files[issue.file] ?? '').slice(0, issue.range.from).split('\n')
  return `${label} · 第 ${lines.length} 行 · 第 ${(lines.at(-1)?.length ?? 0) + 1} 欄`
}

function reveal(issue: StoryIssue) {
  if (!issue.file || !Object.hasOwn(project.value.files, issue.file)) return
  openFile(issue.file)
  jumpTo.value = issue.range && { ...issue.range }
}

async function formatFiles(files: StoryProject['files']) {
  const response = await language({ kind: 'format', files })
  if (response.kind !== 'format') throw new Error('無法取得格式化結果。')
  const { result } = response
  if ('issues' in result) throw new StoryBuildError(result.issues)
  return result.files
}

function withFormattedFiles(draft: StoryProject, files: StoryProject['files']) {
  return Object.entries(files).every(([file, source]) => draft.files[file] === source)
    ? draft : { ...draft, files: { ...draft.files, ...files } }
}

async function formatActiveFile() {
  if (formatting.value || applying.value) return
  const file = activeFile.value
  const template = loadedTemplate.value
  const text = project.value.files[file]
  if (text === undefined) return

  const unchanged = () => loadedTemplate.value === template && project.value.files[file] === text
  formatting.value = true
  failure.value = undefined
  try {
    const files = await formatFiles({ [file]: text })
    if (unchanged()) project.value = withFormattedFiles(project.value, files)
  } catch (cause) {
    if (unchanged()) failure.value = { project: project.value, action: 'format', issues: storyBuildIssues(cause, '格式化') }
  } finally {
    formatting.value = false
  }
}

async function check(compiler: StoryCompiler, project: StoryProject) {
  const issues = validateStoryFiles(compiler, project.files)
  const result = await language({ kind: 'check', files: project.files })
  return result.kind === 'check' ? [...issues, ...result.issues] : issues
}

async function checkDraft(draft: StoryProject) {
  if (!compiler.value) throw new Error('編譯器尚未載入。')
  const checked = live.value
  if (checked?.project === draft && !checked.issues.some(issue => issue.kind === '編輯器')) return checked.issues
  return check(compiler.value, draft)
}

async function transpile(script: string, file: string) {
  const result = await language({ kind: 'transpile', source: script, file })
  if (result.kind !== 'transpile') throw new Error(`無法轉譯 TypeScript 檔案「${file}」。`)
  return result.code
}

function inspect({ kind, file, source, position }: StoryEditorQuery) {
  return language({ kind, file, position, files: { ...project.value.files, [file]: source } })
}

watch([project, compiler], ([draft, currentCompiler], _, onCleanup) => {
  checking.value = false
  if (!currentCompiler) return

  checking.value = true
  let active = true
  const timeout = setTimeout(async () => {
    try {
      const found = await check(currentCompiler, draft)
      if (active) live.value = { project: draft, issues: found }
    } catch (cause) {
      if (active) live.value = { project: draft, issues: storyBuildIssues(cause, '編輯器') }
    } finally {
      if (active) checking.value = false
    }
  }, 300)
  onCleanup(() => {
    active = false
    clearTimeout(timeout)
  })
})

async function apply(formatChanges = true): Promise<StoryApplyResult> {
  if (applying.value || formatting.value) return { status: 'busy' }
  const currentCompiler = compiler.value
  if (!currentCompiler) return { status: 'unavailable' }

  const original = project.value
  const isCurrent = (expected: StoryProject) => !workbenchDisposed && project.value === expected
  let draft = original
  applying.value = true
  failure.value = undefined
  let stage: StoryIssue['kind'] = '編輯器'
  try {
    if (formatChanges) {
      stage = '格式化'
      draft = withFormattedFiles(original, await formatFiles(original.files))
      if (!isCurrent(original)) return { status: 'stale' }
      project.value = draft
    }

    stage = '編輯器'
    const found = await checkDraft(draft)
    if (!isCurrent(draft)) return { status: 'stale' }
    if (found.length) throw new StoryBuildError(found)

    stage = '編譯'
    const built = await buildStory(currentCompiler, draft, transpile)
    if (!isCurrent(draft)) return { status: 'stale' }
    stage = '執行'
    const component = await loadStoryPreview(built)
    if (!isCurrent(draft)) return { status: 'stale' }
    const previous = preview.value
    renderError.value = undefined
    preview.value = component
    await nextTick()
    if (renderError.value) {
      const issue = renderError.value
      renderError.value = undefined
      preview.value = previous
      throw new StoryBuildError([issue])
    }
    appliedProject.value = draft
    return { status: 'applied', entry: draft.entry }
  } catch (cause) {
    if (!isCurrent(draft) && !isCurrent(original)) return { status: 'stale' }
    const issues = storyBuildIssues(cause, stage)
    failure.value = { project: draft, action: 'apply', issues }
    return { status: 'failed', issues }
  } finally {
    applying.value = false
  }
}

useStoryFileExplorerWebMcp({ project, activeFile, updateProject })
useStorySourceEditorWebMcp({ project, activeFile, source, openFile, checkDraft })
useStoryWorkbenchWebMcp({ project, compiler, checkDraft, transpile, apply })

onErrorCaptured((cause) => {
  renderError.value = { kind: '執行', message: errorMessage(cause) }
  return false
})

onMounted(async () => {
  window.addEventListener('keydown', handleWorkbenchKeydown)
  try {
    const loaded = await loadStoryCompiler()
    if (workbenchDisposed) return
    compiler.value = loaded
    await apply(false)
  } catch (cause) {
    if (!workbenchDisposed) failure.value = { project: project.value, action: 'apply', issues: storyBuildIssues(cause, '編輯器') }
  }
})

onBeforeUnmount(() => {
  workbenchDisposed = true
  window.removeEventListener('keydown', handleWorkbenchKeydown)
})
</script>

<template>
  <main class="workbench" lang="zh-Hant">
    <header class="heading">
      <h1>{{ entry.title }} Storybook</h1>
      <NuxtLink to="/">回首頁</NuxtLink>
    </header>

    <div class="toolbar">
      <template v-if="entry.templates.length > 1">
        <label>
          樣板
          <select v-model="templateId">
            <option v-for="template in entry.templates" :key="template.id" :value="template.id">
              {{ template.title }}
            </option>
          </select>
        </label>
        <button type="button" @click="loadTemplate">載入樣板</button>
      </template>
      <button class="apply" type="button" :disabled="!compiler || applying || formatting" @click="apply()">
        {{ applying ? '套用中…' : '套用' }}
      </button>
      <button
        ref="terminalButton"
        type="button"
        :aria-expanded="terminalOpen"
        aria-controls="story-terminal"
        aria-keyshortcuts="Control+`"
        title="終端機（Ctrl + `）"
        @click="toggleTerminal"
      >終端機</button>
      <span v-if="!applying && (appliedProject || currentFailure)" class="status" :class="{ 'status-error': currentFailure }" role="status">
        {{ currentFailure ? (currentFailure.action === 'format' ? '格式化失敗' : '套用失敗') : isApplied ? '已套用' : '有尚未套用的變更' }}
      </span>
    </div>

    <div class="workspace">
      <section class="panel explorer" :class="{ 'explorer-collapsed': !explorerOpen }">
        <div class="explorer-heading">
          <h2 v-show="explorerOpen">檔案總管</h2>
          <button
            type="button"
            :aria-expanded="explorerOpen"
            :aria-label="explorerOpen ? '收合檔案總管' : '展開檔案總管'"
            aria-controls="story-file-explorer"
            @click="explorerOpen = !explorerOpen"
          ><span aria-hidden="true">{{ explorerOpen ? '‹' : '›' }}</span></button>
        </div>
        <StoryFileExplorer
          v-show="explorerOpen"
          id="story-file-explorer"
          ref="fileExplorer"
          :key="loadedTemplate"
          class="explorer-content"
          :project="project"
          :active-file="activeFile"
          @open="openFile"
          @change="updateProject"
        />
      </section>

      <section class="panel code" aria-label="程式碼">
        <div class="code-heading">
          <h2>程式碼</h2>
          <p class="active-path">{{ activeFile.slice(1) }}</p>
          <button type="button" :disabled="formatting || applying" title="編輯器內按 Ctrl / ⌘ + S" @click="formatActiveFile">
            {{ formatting ? '格式化中…' : '格式化' }}
          </button>
        </div>
        <p class="editor-hint">游標停留可查看型別，Ctrl / ⌘ + S 格式化，Ctrl / ⌘ + Enter 套用。</p>
        <StorySourceEditor
          :key="`${loadedTemplate}:${activeFile}`"
          v-model="source"
          :file="activeFile"
          :issues="fileIssues"
          :jump-to="jumpTo"
          :language="inspect"
          @apply="apply()"
          @format="formatActiveFile"
        />
        <p v-if="checking" role="status">正在檢查型別…</p>
        <section v-if="issues.length" class="error" aria-labelledby="story-issues" role="alert">
          <h2 id="story-issues">程式碼問題（{{ issues.length }}）</h2>
          <ul>
            <li v-for="(issue, index) in issues" :key="index">
              <button v-if="issue.file" type="button" @click="reveal(issue)">{{ issueLabel(issue) }}</button>
              <strong v-else>{{ issueLabel(issue) }}</strong>
              <div>{{ issue.message }}</div>
            </li>
          </ul>
        </section>
      </section>

      <section class="panel preview" aria-label="預覽">
        <h2>預覽</h2>
        <div class="preview-body">
          <p v-if="renderError" class="error" role="alert">執行錯誤　{{ renderError.message }}</p>
          <component :is="preview" v-if="preview" />
          <p v-else-if="applying">正在載入範例…</p>
        </div>
      </section>
    </div>
    <StoryTerminal
      :open="terminalOpen"
      :story-name="entry.name"
      :active-file="activeFile"
      :project="project"
      :commands="storyCommands"
      :apply-result="applyTerminalResult"
      @close="closeTerminal"
    />
  </main>
</template>

<style scoped>
:global(body:has(.workbench)) {
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
  margin: 0;
}

:global(#__nuxt:has(.workbench)),
:global(#__nuxt > :has(.workbench)) {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
}

.workbench {
  box-sizing: border-box;
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 12px;
  min-height: 0;
  padding: clamp(12px, 2vw, 24px);
  background: #f5f7fb;
  color: #172235;
  font-family: system-ui, sans-serif;
}

.heading,
.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
}

.heading {
  justify-content: space-between;
}

h1,
h2 {
  margin: 0;
}

h1 {
  font-size: clamp(1.45rem, 4vw, 2rem);
}

h2 {
  font-size: 1.0625rem;
}

.heading a {
  color: #244dc5;
}

.toolbar label {
  display: flex;
  align-items: center;
  gap: 8px;
}

button,
select {
  border: 1px solid #aab7ca;
  border-radius: 6px;
  padding: 7px 10px;
  background: #fff;
  color: inherit;
  font: inherit;
}

button {
  cursor: pointer;
}

button:disabled {
  opacity: 0.65;
  cursor: wait;
}

.apply {
  border-color: #244dc5;
  background: #244dc5;
  color: #fff;
}

.status,
.code p {
  margin: 0;
  font-size: 0.875rem;
  color: #4d5a70;
}

.status-error {
  color: #8e2626;
  font-weight: 650;
}

.workspace {
  display: grid;
  grid-template-columns: auto minmax(0, 1.15fr) minmax(0, 1fr);
  gap: 12px;
}

.panel {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  gap: 10px;
  padding: 12px;
  border: 1px solid #dce3ee;
  border-radius: 10px;
  background: #fff;
}

.explorer {
  inline-size: clamp(170px, 15vw, 234px);
}

.explorer-collapsed {
  inline-size: auto;
  padding: 8px;
}

.explorer-heading,
.code-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}

.explorer-heading button {
  inline-size: 32px;
  block-size: 32px;
  padding: 0;
  font-size: 1.25rem;
  line-height: 1;
}

.explorer-content,
.preview-body {
  min-height: 0;
  overflow: auto;
}

.code {
  block-size: clamp(360px, 65dvh, 640px);
}

.editor-hint {
  line-height: 1.4;
}

.code .active-path {
  flex: 1;
  min-width: 0;
  font-family: ui-monospace, monospace;
  font-weight: 600;
  overflow-wrap: anywhere;
}

.code-heading button {
  padding: 4px 8px;
  font-size: 0.875rem;
}

.preview {
  min-height: 260px;
}

.preview-body {
  flex: 1;
}

.error {
  margin: 0;
  padding: 8px 10px;
  border-radius: 6px;
  background: #fdf0f0;
  color: #8e2626;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

.code > .error {
  max-height: min(22dvh, 180px);
  overflow: auto;
}

.error ul {
  display: grid;
  gap: 8px;
  margin: 8px 0 0;
  padding: 0;
  list-style: none;
}

.error button {
  padding: 2px 6px;
  color: inherit;
  font-weight: 650;
}

@media (min-width: 901px) and (min-height: 540px) {
  :global(body:has(.workbench)) {
    height: 100dvh;
  }

  .workspace {
    flex: 1;
    min-height: 0;
    grid-template-rows: minmax(0, 1fr);
  }

  .code {
    block-size: auto;
  }

  .preview {
    min-height: 0;
  }
}

@media (max-width: 900px) {
  .workspace {
    grid-template-columns: minmax(0, 1fr);
  }

  .explorer {
    inline-size: auto;
  }

  .explorer-heading button span {
    display: inline-block;
    transform: rotate(90deg);
  }

  .explorer-content {
    max-height: min(40dvh, 300px);
  }
}
</style>
