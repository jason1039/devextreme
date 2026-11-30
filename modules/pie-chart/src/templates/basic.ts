import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { DxSeries } from 'devextreme-vue/pie-chart'

const stock = [
  { category: '文具', count: 18 },
  { category: '餐具', count: 12 },
  { category: '家飾', count: 8 },
]`,
  template: `
  <DxPieChart :data-source="stock" :size="{ height: 240 }">
    <DxSeries argument-field="category" value-field="count" />
  </DxPieChart>
`,
} satisfies StoryTemplateDefinition
