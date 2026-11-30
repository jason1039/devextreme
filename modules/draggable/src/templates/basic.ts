import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  template: `
  <div id="drag-boundary" style="height: 180px; border: 1px dashed #94a3b8">
    <DxDraggable boundary="#drag-boundary" :width="120" :height="48">
      <div style="padding: 12px; background: #dbeafe; cursor: grab">拖曳這張卡片</div>
    </DxDraggable>
  </div>
`,
} satisfies StoryTemplateDefinition
