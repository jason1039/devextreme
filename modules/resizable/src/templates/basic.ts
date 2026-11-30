import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  template: `
  <DxResizable :width="200" :height="90" :min-width="125" :min-height="60" handles="right bottom">
    <div style="height: 100%; padding: 12px; background: #dbeafe">拖曳右側或底部調整大小</div>
  </DxResizable>
`,
} satisfies StoryTemplateDefinition
