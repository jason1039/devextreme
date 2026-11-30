import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { ref } from 'vue'

const visible = ref(false)`,
  template: `
  <div>
    <button type="button" @click="visible = true">顯示儲存通知</button>
    <DxToast v-model:visible="visible" message="已儲存" type="success" :display-time="2000" />
  </div>
`,
} satisfies StoryTemplateDefinition
