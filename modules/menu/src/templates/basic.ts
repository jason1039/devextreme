import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  attributes: {
    ':items': "[{ text: '檔案', items: [{ text: '新增' }, { text: '開啟' }] }, { text: '說明', items: [{ text: '關於' }] }]",
  },
} satisfies StoryTemplateDefinition
