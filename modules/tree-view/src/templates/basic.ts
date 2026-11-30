import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  attributes: {
    ':items': "[{ text: '專案', expanded: true, items: [{ text: '前端' }, { text: '後端' }] }, { text: '文件' }]",
    'selection-mode': 'single',
    ':select-by-click': 'true',
  },
} satisfies StoryTemplateDefinition
