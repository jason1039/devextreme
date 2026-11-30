import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { ref } from 'vue'

const minPrice = ref(200)
const maxPrice = ref(800)`,
  template: `
  <div>
    <DxRangeSlider v-model:start="minPrice" v-model:end="maxPrice" :min="0" :max="1000" :step="50" />
    <p>價格範圍 NT$ {{ minPrice }}–{{ maxPrice }}</p>
  </div>
`,
} satisfies StoryTemplateDefinition
