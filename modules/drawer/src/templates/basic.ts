import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { ref } from 'vue'

const opened = ref(false)`,
  template: `
  <DxDrawer v-model:opened="opened" template="navigation" :height="150">
    <template #navigation>
      <nav style="width: 125px; padding: 12px; background: #e2e8f0">
        <a href="#drawer-content">產品總覽</a>
      </nav>
    </template>
    <div id="drawer-content" style="padding: 12px">
      <button type="button" @click="opened = !opened">切換選單</button>
    </div>
  </DxDrawer>
`,
} satisfies StoryTemplateDefinition
