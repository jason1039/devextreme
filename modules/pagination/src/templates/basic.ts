import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { ref } from 'vue'

const page = ref(1)
const size = ref(5)`,
  template: `
  <div>
    <DxPagination v-model:page-index="page" v-model:page-size="size" :item-count="23" :allowed-page-sizes="[5, 10]" />
    <p>第 {{ page }} 頁，每頁 {{ size }} 筆</p>
  </div>
`,
} satisfies StoryTemplateDefinition
