import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { ref } from 'vue'

const status = ref('')
const items = [
  { widget: 'dxButton', location: 'before', options: { text: '新增', onClick: () => { status.value = '新增' } } },
  { widget: 'dxButton', location: 'after', options: { text: '重整', onClick: () => { status.value = '重整' } } },
] satisfies InstanceType<typeof DxToolbar>['$props']['items']`,
  template: `
  <div>
    <DxToolbar :items="items" />
    <p v-if="status" aria-live="polite">執行 {{ status }}</p>
  </div>
`,
} satisfies StoryTemplateDefinition
