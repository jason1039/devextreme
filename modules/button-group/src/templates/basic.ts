import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  attributes: {
    ':items': "[{ text: '日' }, { text: '週' }, { text: '月' }]",
    'key-expr': 'text',
    ':selected-item-keys': "['週']",
  },
} satisfies StoryTemplateDefinition
