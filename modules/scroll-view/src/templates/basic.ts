import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  template: `
  <DxScrollView :height="140" show-scrollbar="always" style="border: 1px solid #cbd5e1">
    <ol>
      <li v-for="item in 12" :key="item" style="padding-block: 8px">訂單 {{ item }}</li>
    </ol>
  </DxScrollView>
`,
} satisfies StoryTemplateDefinition
