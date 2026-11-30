import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { ref } from 'vue'
import type { DxChatTypes } from 'devextreme-vue/chat'

const user = { id: 1, name: '我' }
const messages = ref<DxChatTypes.Message[]>([
  { id: 1, author: { id: 2, name: '客服' }, text: '你好，有什麼可以幫你？', timestamp: Date.now() },
])

function addMessage({ message }: DxChatTypes.MessageEnteredEvent) {
  messages.value = [...messages.value, message]
}`,
  template: `
  <DxChat :user="user" :items="messages" :height="340" @message-entered="addMessage" />
`,
} satisfies StoryTemplateDefinition
