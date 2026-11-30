import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { ref } from 'vue'

const range = ref([2, 6])
const data = [4, 8, 7, 15, 13, 17, 20, 16]`,
  template: `
  <div>
    <DxRangeSelector
      v-model:value="range"
      :data-source="data"
      :scale="{ startValue: 0, endValue: 7, tickInterval: 1 }"
      :size="{ height: 145 }"
    />
    <p>選取範圍 {{ range[0] }}–{{ range[1] }}</p>
  </div>
`,
} satisfies StoryTemplateDefinition
