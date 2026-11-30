import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { DxSeries } from 'devextreme-vue/polar-chart'

const scores = [
  { area: '品質', score: 8 },
  { area: '成本', score: 6 },
  { area: '交期', score: 9 },
  { area: '服務', score: 7 },
]`,
  template: `
  <DxPolarChart :data-source="scores" :size="{ height: 240 }">
    <DxSeries name="評分" argument-field="area" value-field="score" type="area" />
  </DxPolarChart>
`,
} satisfies StoryTemplateDefinition
