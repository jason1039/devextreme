<script setup lang="ts">
import { defineAsyncComponent, type Component } from 'vue'
import { compileStory, loadStoryCompiler, validateStoryFiles, StoryBuildError, type StoryCompiler } from './compileStory'
import { createTemplateProject, type StorybookEntry } from './storyCatalog'
import { errorMessage, type StoryEditorQuery, type StoryIssue, type StoryRange } from './storyLanguageTypes'
import { sameStoryProject, type StoryProject } from './storyProject'
import { useStoryLanguage } from './useStoryLanguage'
import StoryFileExplorer from './StoryFileExplorer.vue'
import StoryTerminal from './StoryTerminal.vue'
import { storyCommands, type StoryCommandResult } from './storyTerminalCommands'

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
const terminalOpen = ref(false)
const terminalButton = ref<HTMLButtonElement>()
const fileExplorer = ref<InstanceType<typeof StoryFileExplorer>>()

const source = computed({
  get: () => project.value.files[activeFile.value] ?? '',
  set: (source: string) => {
    project.value = { ...project.value, files: { ...project.value.files, [activeFile.value]: source } }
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

function closeTerminal() {
  terminalOpen.value = false
  terminalButton.value?.focus()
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

function storyIssues(cause: unknown, kind: StoryIssue['kind']): StoryIssue[] {
  return cause instanceof StoryBuildError ? cause.issues : [{ kind, message: errorMessage(cause) }]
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
    if (unchanged()) failure.value = { project: project.value, action: 'format', issues: storyIssues(cause, '格式化') }
  } finally {
    formatting.value = false
  }
}

async function check(compiler: StoryCompiler, project: StoryProject) {
  const issues = validateStoryFiles(compiler, project.files)
  const result = await language({ kind: 'check', files: project.files })
  return result.kind === 'check' ? [...issues, ...result.issues] : issues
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
      if (active) live.value = { project: draft, issues: storyIssues(cause, '編輯器') }
    } finally {
      if (active) checking.value = false
    }
  }, 300)
  onCleanup(() => {
    active = false
    clearTimeout(timeout)
  })
})

async function apply(formatChanges = true) {
  if (applying.value || formatting.value || !compiler.value) return

  const original = project.value
  let draft = original
  applying.value = true
  failure.value = undefined
  let stage: StoryIssue['kind'] = '編輯器'
  try {
    if (formatChanges) {
      stage = '格式化'
      draft = withFormattedFiles(original, await formatFiles(original.files))
      if (project.value === original) project.value = draft
    }

    stage = '編輯器'
    const found = live.value?.project === draft && !live.value.issues.some(issue => issue.kind === '編輯器')
      ? live.value.issues : await check(compiler.value, draft)
    if (found.length) throw new StoryBuildError(found)

    stage = '執行'
    const component = await compileStory(compiler.value, draft, async (script, file) => {
      const result = await language({ kind: 'transpile', source: script, file })
      if (result.kind !== 'transpile') throw new Error('無法編譯 TypeScript 程式碼。')
      return result.code
    })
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
  } catch (cause) {
    failure.value = { project: draft, action: 'apply', issues: storyIssues(cause, stage) }
  } finally {
    applying.value = false
  }
}

onErrorCaptured((cause) => {
  renderError.value = { kind: '執行', message: errorMessage(cause) }
  return false
})

onMounted(async () => {
  try {
    compiler.value = await loadStoryCompiler()
    await apply(false)
  } catch (cause) {
    failure.value = { project: project.value, action: 'apply', issues: storyIssues(cause, '編輯器') }
  }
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
        @click="terminalOpen = !terminalOpen"
      >終端機</button>
      <span v-if="!applying && (appliedProject || currentFailure)" class="status" :class="{ 'status-error': currentFailure }" role="status">
        {{ currentFailure ? (currentFailure.action === 'format' ? '格式化失敗' : '套用失敗') : isApplied ? '已套用' : '有尚未套用的變更' }}
      </span>
    </div>

    <div class="workspace">
      <section class="panel" aria-label="程式碼">
        <h2>程式碼</h2>
        <div class="code-space">
          <StoryFileExplorer ref="fileExplorer" :key="loadedTemplate" :project="project" :active-file="activeFile" @open="openFile" @change="updateProject" />
          <div class="code">
            <div class="code-heading">
              <p class="active-path">{{ activeFile.slice(1) }}</p>
              <button type="button" :disabled="formatting || applying" title="Shift + Alt + F" @click="formatActiveFile">
                {{ formatting ? '格式化中…' : '格式化' }}
              </button>
            </div>
            <p>游標停留可查看型別，Ctrl / ⌘ + Enter 套用。</p>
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
          </div>
        </div>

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
        <p v-if="renderError" class="error" role="alert">執行錯誤　{{ renderError.message }}</p>
        <component :is="preview" v-if="preview" />
        <p v-else-if="applying">正在載入範例…</p>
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
.workbench {
  box-sizing: border-box;
  min-height: calc(100dvh - 16px);
  padding: clamp(12px, 3vw, 32px);
  background: #f5f7fb;
  color: #172235;
  font-family: system-ui, sans-serif;
}

.heading,
.toolbar,
.workspace {
  max-width: 1280px;
  margin-inline: auto;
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
  margin-bottom: 16px;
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

.toolbar {
  margin-bottom: 14px;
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
  font-size: 0.875rem;
  color: #4d5a70;
}

.status-error {
  color: #8e2626;
  font-weight: 650;
}

.workspace {
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr);
  align-items: start;
  gap: 14px;
}

.panel {
  display: grid;
  min-width: 0;
  gap: 14px;
  padding: 12px;
  border: 1px solid #dce3ee;
  border-radius: 10px;
  background: #fff;
}

.code {
  min-width: 0;
}

.code-space {
  display: grid;
  grid-template-columns: minmax(128px, 26%) minmax(0, 1fr);
  gap: 10px;
  min-width: 0;
}

.code .active-path {
  font-family: ui-monospace, monospace;
  font-weight: 600;
  overflow-wrap: anywhere;
}

.code-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  margin-bottom: 8px;
}

.code-heading .active-path {
  margin: 0;
  min-width: 0;
}

.code-heading button {
  padding: 4px 8px;
  font-size: 0.875rem;
}

.code p {
  margin: 0 0 8px;
}

.preview {
  min-height: 140px;
  overflow: auto;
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

@media (max-width: 760px) {
  .workspace {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 530px) {
  .code-space {
    grid-template-columns: minmax(0, 1fr);
  }
}

</style>
