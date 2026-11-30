import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { ref } from 'vue'

const volume = ref(35)`,
  template: `
  <div>
    <DxSlider v-model:value="volume" :min="0" :max="100" :step="5" />
    <p>音量 {{ volume }}%</p>
  </div>
`,
} satisfies StoryTemplateDefinition
