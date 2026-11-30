import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  attributes: {
    ':items': "[{ label: '資料' }, { label: '確認' }, { label: '完成' }]",
    ':linear': 'false',
  },
} satisfies StoryTemplateDefinition
