import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  attributes: {
    ':file-system-provider': "[{ name: '文件', isDirectory: true, items: [{ name: '說明.txt', isDirectory: false, size: 320 }] }]",
    ':height': '280',
  },
} satisfies StoryTemplateDefinition
