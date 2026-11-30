import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { DxColumn } from 'devextreme-vue/card-view'

const products = [
  { id: 1, name: '帆布袋', price: 280 },
  { id: 2, name: '保溫瓶', price: 640 },
]`,
  template: `
  <DxCardView :data-source="products" key-expr="id" :cards-per-row="2">
    <DxColumn data-field="name" caption="商品" />
    <DxColumn data-field="price" caption="價格" data-type="number" />
  </DxCardView>
`,
} satisfies StoryTemplateDefinition
