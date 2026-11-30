import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { ref } from 'vue'
import type { DxSortableTypes } from 'devextreme-vue/sortable'

const tasks = ref(['確認需求', '製作樣板', '驗收'])

function reorder({ fromIndex, toIndex }: DxSortableTypes.ReorderEvent) {
  const next = [...tasks.value]
  const [task] = next.splice(fromIndex, 1)
  if (task === undefined) return
  next.splice(toIndex, 0, task)
  tasks.value = next
}`,
  template: `
  <DxSortable filter=".task" :move-item-on-drop="false" @reorder="reorder">
    <div
      v-for="task in tasks"
      :key="task"
      class="task"
      style="margin-bottom: 6px; padding: 10px; background: #dbeafe; cursor: grab"
    >{{ task }}</div>
  </DxSortable>
`,
} satisfies StoryTemplateDefinition
