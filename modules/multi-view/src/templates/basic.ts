import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { ref } from 'vue'

const selectedIndex = ref(0)
const items = ['填寫資料', '確認資料', '完成']`,
  template: `
  <div>
    <button type="button" :disabled="selectedIndex === 0" @click="selectedIndex--">上一頁</button>
    <button type="button" :disabled="selectedIndex === items.length - 1" @click="selectedIndex++">下一頁</button>
    <DxMultiView v-model:selected-index="selectedIndex" :items="items" :height="110" />
  </div>
`,
} satisfies StoryTemplateDefinition
