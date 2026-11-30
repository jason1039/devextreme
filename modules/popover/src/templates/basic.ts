import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { ref } from 'vue'

const visible = ref(false)`,
  template: `
  <div>
    <button id="popover-anchor" type="button" @click="visible = !visible">配送說明</button>
    <DxPopover v-model:visible="visible" target="#popover-anchor" position="bottom" :width="215">
      <div>工作日 15:00 前下單，當天出貨。</div>
    </DxPopover>
  </div>
`,
} satisfies StoryTemplateDefinition
