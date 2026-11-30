import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { DxColumn, DxFilterRow } from 'devextreme-vue/data-grid'

const products = [
  { id: 1, name: '帆布袋', price: 280 },
  { id: 2, name: '保溫瓶', price: 640 },
  { id: 3, name: '筆記本', price: 120 },
]`,
  template: `
  <DxDataGrid :data-source="products" key-expr="id" :show-borders="true">
    <DxFilterRow :visible="true" />
    <DxColumn data-field="name" caption="商品" />
    <DxColumn data-field="price" caption="價格" data-type="number" />
  </DxDataGrid>
`,
} satisfies StoryTemplateDefinition
