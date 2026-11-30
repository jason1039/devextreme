import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { DxSimpleItem } from 'devextreme-vue/form'

const contact = { name: '王小明', email: 'ming@example.com' }`,
  template: `
  <DxForm :form-data="contact">
    <DxSimpleItem data-field="name" :label="{ text: '姓名' }" />
    <DxSimpleItem data-field="email" :label="{ text: '電子郵件' }" :editor-options="{ mode: 'email' }" />
  </DxForm>
`,
} satisfies StoryTemplateDefinition
