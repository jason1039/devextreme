import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  attributes: {
    'upload-mode': 'useForm',
    accept: 'image/*',
    'select-button-text': '選擇圖片',
    'label-text': '或把圖片拖到這裡',
  },
} satisfies StoryTemplateDefinition
