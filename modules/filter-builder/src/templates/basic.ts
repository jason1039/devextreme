import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { ref } from 'vue'

const fields = [
  { dataField: 'status', caption: '狀態' },
  { dataField: 'amount', caption: '金額', dataType: 'number' },
] satisfies InstanceType<typeof DxFilterBuilder>['$props']['fields']
const value = ref(['amount', '>', 1000])`,
  template: `
  <div>
    <DxFilterBuilder v-model:value="value" :fields="fields" />
    <pre>{{ JSON.stringify(value) }}</pre>
  </div>
`,
} satisfies StoryTemplateDefinition
