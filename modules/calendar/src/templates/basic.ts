import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { ref } from 'vue'

const value = ref(new Date(2026, 10, 26))`,
  attributes: {
    'v-model:value': 'value',
    ':show-today-button': 'true',
  },
} satisfies StoryTemplateDefinition
