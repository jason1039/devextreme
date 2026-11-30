<script setup lang="ts">
import { DxChat, type DxChatTypes } from 'devextreme-vue/chat'
import 'devextreme/dist/css/dx.light.css'
import type { ChatMessage, ChatModel, ChatSession, ChatToolCall } from '#shared/chatgpt'
import { useBrowserWebMcp, type BrowserTool } from '~/utils/browserWebMcp'
import { respondWithChatgpt } from '~/utils/chatgptResponses'
import { ChatgptError, chatgptApiResource, createLocalChatgpt, supportsLocalChatgpt } from '~/utils/localChatgpt'

const me = { id: 'user', name: '你' }
const assistant = { id: 'assistant', name: 'ChatGPT' }
const config = useRuntimeConfig()
const apiBase = config.public.chatgptIisProxy ? `${config.app.baseURL}api/chatgpt` : chatgptApiResource
const chatgpt = createLocalChatgpt(config.app.baseURL, apiBase)
const localSignIn = ref(false)
const session = ref<ChatSession>({ kind: 'signed-out' })
const models = ref<ChatModel[]>([])
const model = ref('')
const messages = ref<ChatMessage[]>([])
const items = ref<DxChatTypes.Message[]>([])
const loading = ref(true)
const busy = ref(false)
const errorMessage = ref('')
const modelLoadError = ref<{ kind: 'network' | 'catalog', message: string }>()
const providerInput = ref('')
const provider = shallowRef<URL>()
const providerFrame = ref<HTMLIFrameElement>()
const tools = shallowRef<BrowserTool[]>([])
const toolMessage = ref('')
const approval = shallowRef<{ call: ChatToolCall, tool: BrowserTool, resolve: (value: boolean) => void }>()
const { isSupported: webMcpSupported, discoverTools, executeTool } = useBrowserWebMcp(refreshTools)
let activeRequest: AbortController | undefined

const canChooseModel = computed(() => models.value.length > 0 || modelLoadError.value?.kind === 'network')
const canSend = computed(() => session.value.kind === 'connected' && session.value.planEnabled && canChooseModel.value && Boolean(model.value))
const typingUsers = computed(() => busy.value && !approval.value ? [assistant] : [])

function showError(error: unknown, fallback: string) {
  errorMessage.value = error instanceof ChatgptError ? error.message : fallback
}

async function loadAccount() {
  try {
    session.value = await chatgpt.readLogin()
  } catch (error) {
    showError(error, '無法完成 ChatGPT 登入，請再試一次。')
  } finally {
    loading.value = false
  }
  if (session.value.kind === 'connected' && session.value.planEnabled) await loadModels()
}

async function loadModels() {
  loading.value = true
  modelLoadError.value = undefined
  try {
    models.value = await chatgpt.listModels()
    model.value = models.value.find(option => option.id === model.value)?.id ?? models.value[0]?.id ?? ''
    if (!model.value) modelLoadError.value = { kind: 'catalog', message: '此帳號目前沒有可用的 ChatGPT 模型。' }
  } catch (error) {
    modelLoadError.value = error instanceof TypeError
      ? { kind: 'network', message: '已登入 ChatGPT。瀏覽器無法讀取模型清單，可輸入帳號可用的模型 ID。' }
      : { kind: 'catalog', message: error instanceof ChatgptError ? error.message : '無法載入 ChatGPT 模型清單。' }
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  localSignIn.value = supportsLocalChatgpt()
  await loadAccount()
  if (webMcpSupported.value) await refreshTools()
})

async function signIn() {
  loading.value = true
  errorMessage.value = ''
  try {
    await chatgpt.signIn()
  } catch (error) {
    showError(error, '無法開始 ChatGPT 登入。')
    loading.value = false
  }
}

async function signOut() {
  loading.value = true
  errorMessage.value = ''
  try {
    const revoked = await chatgpt.signOut()
    session.value = { kind: 'signed-out' }
    models.value = []
    model.value = ''
    modelLoadError.value = undefined
    clearChat()
    if (!revoked) errorMessage.value = '已清除本頁的登入資料。可在 ChatGPT 帳號設定管理授權連線。'
  } catch (error) {
    showError(error, '無法完成登出。')
  } finally {
    loading.value = false
  }
}

function clearChat() {
  items.value = []
  messages.value = []
}

async function refreshTools() {
  const url = provider.value
  const frame = providerFrame.value
  if (url && !frame) return []
  try {
    const discovered = await discoverTools(url && frame ? { origin: url.origin, frame } : undefined)
    if (provider.value === url && providerFrame.value === frame) {
      tools.value = discovered
      toolMessage.value = url && !discovered.length ? '找不到已公開給本頁的工具。' : ''
    }
    return discovered
  } catch {
    if (provider.value === url && providerFrame.value === frame) {
      tools.value = []
      toolMessage.value = '無法讀取 WebMCP 工具，請確認瀏覽器支援與工具頁面權限。'
    }
    return []
  }
}

function connectProvider() {
  try {
    const url = new URL(providerInput.value.trim())
    if ((url.protocol !== 'https:' && url.origin !== location.origin) || url.username || url.password) {
      throw new Error('Invalid tool URL')
    }
    if (provider.value?.href === url.href) {
      void refreshTools()
      return
    }
    provider.value = url
    tools.value = []
    toolMessage.value = '正在載入工具頁面。'
  } catch {
    toolMessage.value = '請輸入 HTTPS 工具頁面網址，或與本頁同來源的網址。'
  }
}

async function disconnectProvider() {
  provider.value = undefined
  providerInput.value = ''
  await refreshTools()
}

function approveTool(value: boolean) {
  approval.value?.resolve(value)
  approval.value = undefined
}

function stopResponse() {
  activeRequest?.abort()
  approveTool(false)
}

onBeforeUnmount(stopResponse)

function keepChatLineBreak(event: KeyboardEvent) {
  if (event.key !== 'Enter' || !(event.target instanceof HTMLTextAreaElement)) return
  if (event.isComposing || event.keyCode === 229 || (!event.ctrlKey && !event.metaKey)) event.stopPropagation()
}

async function sendMessage({ message }: DxChatTypes.MessageEnteredEvent) {
  const content = message.type === 'image' ? '' : message.text?.trim()
  if (!content || !canSend.value || loading.value || busy.value) return
  if (content.length > 16_000) {
    errorMessage.value = '單則訊息最多 16,000 個字元。'
    return
  }

  busy.value = true
  errorMessage.value = ''
  const controller = new AbortController()
  activeRequest = controller
  items.value = [...items.value, { ...message, text: content }]

  try {
    const discovered = webMcpSupported.value ? await refreshTools() : []
    const available = new Map(discovered.map(tool => [tool.definition.name, tool]))
    const history: ChatMessage[] = [...messages.value.slice(-39), { role: 'user', content }]
    const text = await respondWithChatgpt({
      apiBase,
      model: model.value,
      messages: history,
      tools: discovered.map(tool => tool.definition),
      accessToken: chatgpt.accessToken,
      signal: controller.signal,
      executeTool: async (call) => {
        const tool = available.get(call.name)
        if (!tool) return 'Error: No matching WebMCP tool is available.'
        const allowed = !tool.needsConfirmation || await new Promise<boolean>((resolve) => {
          approval.value = { call, tool, resolve }
        })
        controller.signal.throwIfAborted()
        return allowed
          ? executeTool(tool, call, AbortSignal.any([controller.signal, AbortSignal.timeout(30_000)]))
          : 'Error: The user declined this tool call.'
      },
    })
    items.value = [...items.value, { author: assistant, text, timestamp: new Date() }]
    messages.value = [...history, { role: 'assistant', content: text.slice(0, 16_000) }]
  } catch (error) {
    if (!controller.signal.aborted) showError(error, 'ChatGPT 這次沒有完成回覆，請再試一次。')
  } finally {
    activeRequest = undefined
    busy.value = false
  }
}
</script>

<template>
  <div class="chat-conversation">
    <section class="account-bar" aria-label="ChatGPT 帳號">
      <p v-if="session.kind === 'connected'" class="account">
        <strong>{{ session.account }}</strong>
        <span>{{ session.planEnabled ? '使用你的 ChatGPT 方案' : '尚未授權使用 ChatGPT 方案' }}</span>
      </p>
      <p v-else-if="localSignIn">登入自己的 ChatGPT 帳號以開始對話。</p>
      <p v-else-if="!loading">此網址的 ChatGPT 登入尚未開放。可在本機 127.0.0.1 預覽靜態產物。</p>
      <div class="actions">
        <button v-if="localSignIn && (session.kind === 'signed-out' || !session.planEnabled)" type="button" class="primary"
          :disabled="loading || busy" @click="signIn">Continue with ChatGPT</button>
        <template v-if="session.kind === 'connected'">
          <a v-if="session.planEnabled" href="https://chatgpt.com/settings/usage" target="_blank" rel="noopener noreferrer">管理用量</a>
          <button v-if="session.planEnabled && errorMessage" type="button" :disabled="loading || busy" @click="signIn">重新登入</button>
          <button type="button" :disabled="loading || busy" @click="signOut">登出</button>
        </template>
      </div>
    </section>

    <section class="conversation" aria-label="對話">
      <div class="conversation-controls">
        <label v-if="models.length">模型
          <select v-model="model" :disabled="busy">
            <option v-for="option in models" :key="option.id" :value="option.id">{{ option.name }}</option>
          </select>
        </label>
        <label v-else-if="modelLoadError?.kind === 'network'">模型 ID
          <input v-model.trim="model" type="text" placeholder="gpt-6.2-sol" :disabled="loading || busy">
        </label>
        <button v-if="busy" type="button" @click="stopResponse">停止</button>
        <button v-else type="button" :disabled="!items.length" @click="clearChat">新對話</button>
      </div>
      <div v-if="modelLoadError" class="error actions" role="alert">
        <span>{{ modelLoadError.message }}</span>
        <button type="button" :disabled="loading || busy" @click="loadModels">重新載入模型</button>
      </div>
      <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>
      <div @keydown.capture="keepChatLineBreak" @keyup.capture="keepChatLineBreak">
        <DxChat :items="items" :user="me" :typing-users="typingUsers" :disabled="!canSend || loading || busy"
          :show-day-headers="false" :show-message-timestamp="false"
          height="clamp(210px, calc(70dvh - 14rem), 360px)" @message-entered="sendMessage" />
      </div>
      <p v-if="canSend" class="chat-keyboard-hint">Enter 換行，Ctrl / ⌘ + Enter 送出。</p>
      <div v-if="approval" class="approval" role="alert">
        <strong>ChatGPT 要執行 {{ approval.call.name }}</strong>
        <p>{{ approval.tool.definition.description }}</p>
        <pre>{{ approval.call.arguments }}</pre>
        <div class="actions">
          <button type="button" @click="approveTool(false)">拒絕</button>
          <button type="button" class="primary" @click="approveTool(true)">允許執行</button>
        </div>
      </div>
    </section>

    <details class="tool-settings">
      <summary>WebMCP 工具 <span>{{ tools.length }} 個可用</span></summary>
      <p v-if="!webMcpSupported">此瀏覽器未提供 WebMCP 工具探索與執行功能。</p>
      <template v-else>
        <form class="provider-form" @submit.prevent="connectProvider">
          <label>工具頁面網址
            <input v-model="providerInput" type="url" placeholder="https://example.com/tools" required :disabled="busy">
          </label>
          <button type="submit" :disabled="busy">連接工具頁面</button>
          <button v-if="provider" type="button" :disabled="busy" @click="disconnectProvider">中斷連接</button>
          <button type="button" :disabled="busy" @click="refreshTools">重新掃描</button>
        </form>
        <p v-if="toolMessage" role="status">{{ toolMessage }}</p>
        <ul v-if="tools.length">
          <li v-for="tool in tools" :key="tool.definition.name">
            <code>{{ tool.definition.name }}</code> {{ tool.definition.description }}
          </li>
        </ul>
        <iframe v-if="provider" :key="provider.href" ref="providerFrame" :src="provider.href"
          allow="tools" referrerpolicy="no-referrer" title="WebMCP 工具頁面" @load="refreshTools" />
      </template>
    </details>
  </div>
</template>

<style scoped>
.chat-conversation {
  padding: 0 12px;
}

a { color: #244dc5; }

.account-bar, .conversation, .tool-settings {
  margin-block: 12px;
  border: 1px solid #dce3ee;
  border-radius: 12px;
}

.account-bar, .conversation-controls, .provider-form, .actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.account-bar, .conversation-controls { justify-content: space-between; }
.account-bar, .conversation-controls, .tool-settings, .approval { padding: 12px 16px; }
.account-bar p { margin: 0; overflow-wrap: anywhere; }
.account span { display: block; color: #485975; font-size: 0.9rem; }
.conversation :deep(.dx-chat) { min-height: 0; }
.chat-keyboard-hint { margin: 0; padding: 4px 12px 8px; color: #485975; font-size: 0.8rem; }

button, select, input {
  box-sizing: border-box;
  border: 1px solid #bfcce0;
  border-radius: 6px;
  padding: 7px 10px;
  background: #fff;
  color: inherit;
  font: inherit;
}

button { cursor: pointer; }
button:disabled { cursor: default; opacity: 0.55; }
.primary { border-color: #244dc5; background: #244dc5; color: #fff; }
.error { margin: 0; padding: 10px 16px; background: #fff2f2; color: #9d2727; }
.approval { background: #f2f6ff; }
.approval pre { overflow: auto; white-space: pre-wrap; overflow-wrap: anywhere; }

.tool-settings summary { cursor: pointer; }
.tool-settings summary span { margin-inline-start: 8px; color: #485975; font-size: 0.9rem; }
.provider-form { margin-top: 12px; }
.provider-form label { display: grid; flex: 1 1 240px; gap: 4px; }
.tool-settings iframe { display: block; width: 100%; height: 220px; margin-top: 12px; border: 1px solid #dce3ee; }
</style>
