import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { DxItem } from 'devextreme-vue/splitter'`,
  template: `
  <DxSplitter :height="135">
    <DxItem size="40%" :resizable="true">
      <div style="padding: 14px; background: #dbeafe; height: 100%">左面板</div>
    </DxItem>
    <DxItem :resizable="true">
      <div style="padding: 14px; background: #dcfce7; height: 100%">右面板</div>
    </DxItem>
  </DxSplitter>
`,
} satisfies StoryTemplateDefinition
