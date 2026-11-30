import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { DxItem } from 'devextreme-vue/box'`,
  template: `
  <DxBox direction="row" :height="90">
    <DxItem :ratio="1"><div style="padding: 16px; background: #dbeafe">左欄</div></DxItem>
    <DxItem :ratio="2"><div style="padding: 16px; background: #e0f2e9">右欄（兩倍寬）</div></DxItem>
  </DxBox>
`,
} satisfies StoryTemplateDefinition
