import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { ref } from 'vue'

const enabled = ref(true)`,
  template: `
  <div>
    <DxSwitch v-model:value="enabled" :element-attr="{ 'aria-label': '通知' }" />
    <p>通知{{ enabled ? '已開啟' : '已關閉' }}</p>
  </div>
`,
} satisfies StoryTemplateDefinition
