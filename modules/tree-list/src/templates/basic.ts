import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { DxColumn } from 'devextreme-vue/tree-list'

const teams = [
  { id: 1, parentId: 0, name: '產品部' },
  { id: 2, parentId: 1, name: '設計組' },
  { id: 3, parentId: 1, name: '開發組' },
]`,
  template: `
  <DxTreeList
    :data-source="teams"
    key-expr="id"
    parent-id-expr="parentId"
    :auto-expand-all="true"
    :show-borders="true"
  >
    <DxColumn data-field="name" caption="部門" />
  </DxTreeList>
`,
} satisfies StoryTemplateDefinition
