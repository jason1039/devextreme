import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { ref } from 'vue'

const visible = ref(false)`,
  template: `
  <div id="load-panel-area" style="position: relative; min-height: 160px">
    <button type="button" @click="visible = true">顯示載入面板</button>
    <DxLoadPanel
      v-model:visible="visible"
      container="#load-panel-area"
      :position="{ of: '#load-panel-area' }"
      :hide-on-outside-click="true"
      message="載入中，點面板外關閉"
    />
  </div>
`,
} satisfies StoryTemplateDefinition
