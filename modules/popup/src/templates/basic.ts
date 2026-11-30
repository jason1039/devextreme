import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { ref } from 'vue'

const visible = ref(false)`,
  template: `
  <div>
    <button type="button" @click="visible = true">開啟訂單明細</button>
    <DxPopup v-model:visible="visible" title="訂單明細" :width="300" :height="165" :show-close-button="true">
      <div>商品：帆布袋 × 1</div>
    </DxPopup>
  </div>
`,
} satisfies StoryTemplateDefinition
