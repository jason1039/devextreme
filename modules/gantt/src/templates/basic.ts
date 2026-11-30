import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { DxColumn, DxDependencies, DxTasks } from 'devextreme-vue/gantt'

const start = new Date()
start.setHours(9, 0, 0, 0)
const day = (offset: number) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + offset, 9)
const tasks = [
  { id: 1, parentId: 0, title: '確認需求', start, end: day(1), progress: 100 },
  { id: 2, parentId: 0, title: '製作原型', start: day(1), end: day(3), progress: 40 },
]
const dependencies = [{ id: 1, predecessorId: 1, successorId: 2, type: 0 }]`,
  template: `
  <DxGantt :height="300" :task-list-width="175" scale-type="days">
    <DxTasks :data-source="tasks" />
    <DxDependencies :data-source="dependencies" />
    <DxColumn data-field="title" caption="工作項目" />
  </DxGantt>
`,
} satisfies StoryTemplateDefinition
