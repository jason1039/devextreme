import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { ref } from 'vue'

const visible = ref(false)
const choice = ref('')
const items = [{ text: '複製' }, { text: '封存' }]`,
  template: `
  <div>
    <button type="button" @click="visible = true">選擇動作</button>
    <DxActionSheet v-model:visible="visible" :items="items" @item-click="choice = $event.itemData?.text ?? ''" />
    <p v-if="choice">已選擇 {{ choice }}</p>
  </div>
`,
} satisfies StoryTemplateDefinition
