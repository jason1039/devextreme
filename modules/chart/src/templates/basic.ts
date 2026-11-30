import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { DxSeries } from 'devextreme-vue/chart'

const sales = [
  { month: '一月', orders: 18 },
  { month: '二月', orders: 32 },
  { month: '三月', orders: 25 },
]`,
  template: `
  <DxChart :data-source="sales" :size="{ height: 240 }">
    <DxSeries name="訂單" argument-field="month" value-field="orders" type="bar" />
  </DxChart>
`,
} satisfies StoryTemplateDefinition
