import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { ref } from 'vue'

const choice = ref('')
const items = [{ text: '重新命名' }, { text: '建立副本' }]`,
  template: `
  <div>
    <button id="context-menu-target" type="button">在這裡按滑鼠右鍵</button>
    <DxContextMenu
      target="#context-menu-target"
      :items="items"
      @item-click="choice = $event.itemData?.text ?? ''"
    />
    <p v-if="choice">已選擇 {{ choice }}</p>
  </div>
`,
} satisfies StoryTemplateDefinition
