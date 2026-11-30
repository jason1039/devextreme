import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { ref } from 'vue'

const count = ref(0)`,
  template: `
  <div>
    <DxButton text="加一" type="default" @click="count++" />
    <p aria-live="polite">點擊次數 {{ count }}</p>
  </div>
`,
} satisfies StoryTemplateDefinition
