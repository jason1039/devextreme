import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import DxTextBox from 'devextreme-vue/text-box'
import { DxEmailRule, DxRequiredRule } from 'devextreme-vue/validator'`,
  template: `
  <DxTextBox mode="email" value="example" placeholder="電子郵件" value-change-event="input"
    :input-attr="{ 'aria-label': '電子郵件' }">
    <DxValidator>
      <DxRequiredRule message="請輸入電子郵件" />
      <DxEmailRule message="請輸入有效的電子郵件，例如 name@example.com" />
    </DxValidator>
  </DxTextBox>
`,
} satisfies StoryTemplateDefinition
