import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import DxPivotGrid from 'devextreme-vue/pivot-grid'
import PivotGridDataSource from 'devextreme/ui/pivot_grid/data_source'

const dataSource = new PivotGridDataSource({
  fields: [
    { dataField: 'city', caption: '城市', area: 'row' },
    { dataField: 'quarter', caption: '季度', area: 'column' },
    { dataField: 'orders', caption: '訂單', area: 'data', summaryType: 'sum' },
  ],
  store: [
    { city: '台北', quarter: 'Q1', orders: 12 },
    { city: '台北', quarter: 'Q2', orders: 16 },
    { city: '高雄', quarter: 'Q1', orders: 8 },
  ],
})`,
  template: `
  <div>
    <DxPivotGrid :data-source="dataSource" :show-borders="true" />
    <DxPivotGridFieldChooser :data-source="dataSource" :height="280" />
  </div>
`,
} satisfies StoryTemplateDefinition
