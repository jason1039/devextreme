import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `const tasks = [
  { id: 1, text: '接單', type: 'rectangle' },
  { id: 2, text: '出貨', type: 'rectangle' },
]

const links = [{ id: 1, from: 1, to: 2 }]`,
  template: `
  <DxDiagram
    :height="300"
    :nodes="{ dataSource: tasks, keyExpr: 'id', textExpr: 'text', typeExpr: 'type', autoLayout: { type: 'layered' } }"
    :edges="{ dataSource: links, keyExpr: 'id', fromExpr: 'from', toExpr: 'to' }"
    :read-only="true"
    :simple-view="true"
  />
`,
} satisfies StoryTemplateDefinition
