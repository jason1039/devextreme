import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  attributes: {
    ':items': "[{ id: 1, name: '台北' }, { id: 2, name: '台中' }, { id: 3, name: '高雄' }]",
    'value-expr': 'id',
    'display-expr': 'name',
    ':value': '1',
    placeholder: '查找城市',
  },
} satisfies StoryTemplateDefinition
