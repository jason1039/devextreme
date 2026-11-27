<script setup lang="ts">
import { isInFolder, moveStoryPath, parentFolder, projectFolders, removeStoryPath, setStoryPath, storyPath, type StoryProject } from './storyProject'
import { errorMessage } from './storyLanguageTypes'

const props = defineProps<{ project: StoryProject, activeFile: string }>()
const emit = defineEmits<{
  open: [path: string]
  change: [project: StoryProject, activeFile?: string]
}>()

type Row = { path: string, name: string, folder: boolean, depth: number }
type Action = 'file' | 'folder' | 'move' | 'remove'

const selected = ref(props.activeFile)
const collapsed = ref(new Set<string>())
const action = ref<Action>()
const target = ref('')
const message = ref('')
const pathInput = ref<HTMLInputElement>()
const fileList = ref<HTMLUListElement>()
const folders = computed(() => projectFolders(props.project))
const selectedFile = computed(() => Object.hasOwn(props.project.files, selected.value))
const canDelete = computed(() => selected.value !== '/' && !isInFolder(props.project.entry, selected.value))
const labels: Record<Action, string> = { file: '新增檔案', folder: '新增資料夾', move: '移動或重新命名', remove: '刪除' }

const rows = computed(() => {
  const children = new Map<string, Row[]>()
  for (const path of [...folders.value, ...Object.keys(props.project.files)]) {
    const parent = parentFolder(path)
    const row = { path, name: path.slice(path.lastIndexOf('/') + 1), folder: folders.value.has(path), depth: path.split('/').length - 2 }
    const siblings = children.get(parent)
    if (siblings) siblings.push(row)
    else children.set(parent, [row])
  }

  const visible: Row[] = []
  function visit(parent: string) {
    const siblings = children.get(parent) ?? []
    siblings.sort((a, b) => Number(b.folder) - Number(a.folder) || a.name.localeCompare(b.name))
    for (const row of siblings) {
      visible.push(row)
      if (row.folder && !collapsed.value.has(row.path)) visit(row.path)
    }
  }
  visit('/')
  return visible
})

watch(() => props.activeFile, (file) => {
  selected.value = file
  action.value = undefined
  for (let parent = parentFolder(file); parent !== '/'; parent = parentFolder(parent)) collapsed.value.delete(parent)
})

watch(() => props.project.files, (files) => {
  if (selected.value !== '/' && !Object.hasOwn(files, selected.value) && !folders.value.has(selected.value)) {
    selected.value = props.activeFile
  }
})

function select(row: Row) {
  action.value = undefined
  selected.value = row.path
  if (!row.folder) emit('open', row.path)
  else if (collapsed.value.has(row.path)) collapsed.value.delete(row.path)
  else collapsed.value.add(row.path)
}

async function revealFolder(path: string) {
  selected.value = path
  action.value = undefined
  for (let folder = path; folder !== '/'; folder = parentFolder(folder)) collapsed.value.delete(folder)
  await nextTick()
  const row = [...(fileList.value?.querySelectorAll<HTMLButtonElement>('[data-path]') ?? [])]
    .find(button => button.dataset.path === path)
  row?.focus()
}

defineExpose({ revealFolder })

async function begin(next: Action) {
  action.value = next
  message.value = ''
  const folder = selectedFile.value ? parentFolder(selected.value) : selected.value
  target.value = next === 'move' ? selected.value.slice(1) : folder === '/' ? '' : `${folder.slice(1)}/`
  await nextTick()
  pathInput.value?.focus()
}

function submit() {
  try {
    const project = props.project
    const path = selected.value
    if (action.value === 'remove') {
      emit('change', removeStoryPath(project, path))
      selected.value = parentFolder(path)
    } else if (action.value) {
      const next = storyPath(target.value)
      if (action.value === 'move') {
        const active = isInFolder(props.activeFile, path) ? next + props.activeFile.slice(path.length) : props.activeFile
        emit('change', moveStoryPath(project, path, next), active)
      } else {
        emit('change', setStoryPath(project, next, action.value), action.value === 'file' ? next : undefined)
      }
      selected.value = next
      for (let parent = parentFolder(next); parent !== '/'; parent = parentFolder(parent)) collapsed.value.delete(parent)
    }
    action.value = undefined
  } catch (cause) {
    message.value = errorMessage(cause)
  }
}
</script>

<template>
  <aside class="files" aria-label="檔案總管">
    <div class="file-actions">
      <button type="button" @click="begin('file')">新增檔案</button>
      <button type="button" @click="begin('folder')">新增資料夾</button>
    </div>

    <ul ref="fileList" class="file-list" aria-label="專案檔案">
      <li><button type="button" data-path="/" :aria-current="selected === '/' || undefined" @click="selected = '/'; action = undefined">根目錄</button></li>
      <li v-for="row in rows" :key="row.path" :style="{ '--level': row.depth + 1 }">
        <button
          type="button"
          :title="row.path.slice(1)"
          :data-path="row.path"
          :aria-expanded="row.folder ? !collapsed.has(row.path) : undefined"
          :aria-current="selected === row.path || undefined"
          @click="select(row)"
        >
          <span v-if="row.folder" aria-hidden="true">{{ collapsed.has(row.path) ? '▸' : '▾' }}</span>
          <span>{{ row.name }}</span>
          <small v-if="project.entry === row.path">入口</small>
        </button>
      </li>
    </ul>

    <div v-if="selected !== '/'" class="file-actions">
      <button v-if="selectedFile && selected.endsWith('.vue') && selected !== project.entry" type="button" @click="emit('change', { ...project, entry: selected })">設為入口</button>
      <button type="button" @click="begin('move')">移動或重新命名</button>
      <button v-if="canDelete" type="button" @click="begin('remove')">刪除</button>
    </div>

    <form v-if="action" class="file-form" @submit.prevent="submit">
      <p v-if="action === 'remove'">刪除 {{ selected.slice(1) }}？</p>
      <label v-else>
        {{ action === 'move' ? '新路徑' : '路徑' }}
        <input ref="pathInput" v-model="target" :placeholder="action === 'folder' ? 'components' : 'components/Preview.vue'" required>
      </label>
      <p v-if="message" class="file-error" role="alert">{{ message }}</p>
      <div class="file-actions">
        <button type="submit">{{ labels[action] }}</button>
        <button type="button" @click="action = undefined">取消</button>
      </div>
    </form>
  </aside>
</template>

<style scoped>
.files {
  display: grid;
  align-content: start;
  min-width: 0;
  gap: 8px;
  font-size: 0.8rem;
}

.file-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.file-list {
  max-height: 280px;
  overflow: auto;
  margin: 0;
  padding: 3px;
  border: 1px solid #dce3ee;
  border-radius: 6px;
  list-style: none;
}

.file-list button {
  display: flex;
  align-items: baseline;
  gap: 4px;
  width: 100%;
  min-width: max-content;
  padding-inline-start: calc(5px + var(--level, 0) * 10px);
  border-color: transparent;
  text-align: left;
}

button,
input {
  box-sizing: border-box;
  border: 1px solid #aab7ca;
  border-radius: 4px;
  padding: 4px 6px;
  background: #fff;
  color: inherit;
  font: inherit;
}

button {
  cursor: pointer;
}

button[aria-current='true'] {
  background: #e5edff;
  color: #18399d;
}

small {
  color: #4d5a70;
}

.file-form,
.file-form label {
  display: grid;
  gap: 5px;
}

.file-form input {
  min-width: 0;
  width: 100%;
}

.file-form p {
  margin: 0;
  overflow-wrap: anywhere;
}

.file-error {
  color: #8e2626;
}
</style>
