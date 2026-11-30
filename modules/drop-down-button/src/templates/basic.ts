import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { ref } from 'vue'

const choice = ref('')
const items = [{ text: 'PDF' }, { text: 'CSV' }]`,
  template: `
  <div>
    <DxDropDownButton text="匯出格式" :items="items" @item-click="choice = $event.itemData.text" />
    <p v-if="choice">已選擇 {{ choice }}</p>
  </div>
`,
} satisfies StoryTemplateDefinition
