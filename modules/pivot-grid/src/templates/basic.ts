import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  attributes: {
    ':data-source': "{ fields: [{ dataField: 'city', caption: '城市', area: 'row' }, { dataField: 'orders', caption: '訂單', area: 'data', summaryType: 'sum' }], store: [{ city: '台北', orders: 12 }, { city: '高雄', orders: 8 }, { city: '台北', orders: 4 }] }",
    ':show-borders': 'true',
  },
} satisfies StoryTemplateDefinition
