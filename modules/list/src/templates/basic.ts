import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  attributes: {
    ':items': "['待處理', '處理中', '已完成']",
    'selection-mode': 'single',
  },
} satisfies StoryTemplateDefinition
