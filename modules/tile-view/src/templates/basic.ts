import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `const categories = [
  { name: '文具', color: '#dbeafe' },
  { name: '家飾', color: '#dcfce7' },
  { name: '餐具', color: '#fef3c7' },
]`,
  template: `
  <DxTileView :items="categories" :height="150" :base-item-width="100" :base-item-height="76">
    <template #item="{ data }">
      <div :style="{ background: data.color, height: '100%', padding: '14px' }">{{ data.name }}</div>
    </template>
  </DxTileView>
`,
} satisfies StoryTemplateDefinition
