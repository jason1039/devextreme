import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { onBeforeMount, onBeforeUnmount, ref } from 'vue'
import { config } from 'devextreme/common'

const count = ref(0)
const previous = config().floatingActionButtonConfig

onBeforeMount(() => config({
  floatingActionButtonConfig: {
    ...previous,
    position: { of: '#speed-dial-area', my: 'right bottom', at: 'right bottom', offset: '-16 -16' },
  },
}))

onBeforeUnmount(() => config({ floatingActionButtonConfig: previous ?? {} }))`,
  template: `
  <div id="speed-dial-area" style="position: relative; min-height: 145px">
    <p aria-live="polite">已新增 {{ count }} 筆</p>
    <DxSpeedDialAction
      icon="add"
      label="新增"
      hint="新增一筆"
      @click="count++"
    />
  </div>
`,
} satisfies StoryTemplateDefinition
