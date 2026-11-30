import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  attributes: {
    ':data-source': "['台北', '台中', '台南', '高雄']",
    placeholder: '輸入城市，例如「台」',
    ':input-attr': "{ 'aria-label': '城市' }",
  },
} satisfies StoryTemplateDefinition
