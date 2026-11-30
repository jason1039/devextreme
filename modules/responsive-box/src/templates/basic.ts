import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { DxCol, DxItem, DxLocation, DxRow } from 'devextreme-vue/responsive-box'`,
  template: `
  <DxResponsiveBox :height="105">
    <DxRow :ratio="1" />
    <DxCol :ratio="1" />
    <DxCol :ratio="2" />
    <DxItem>
      <DxLocation :row="0" :col="0" />
      <div style="padding: 14px; background: #dbeafe">導覽</div>
    </DxItem>
    <DxItem>
      <DxLocation :row="0" :col="1" />
      <div style="padding: 14px; background: #dcfce7">內容</div>
    </DxItem>
  </DxResponsiveBox>
`,
} satisfies StoryTemplateDefinition
