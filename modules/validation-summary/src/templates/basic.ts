import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import DxValidationGroup from 'devextreme-vue/validation-group'
import DxButton, { type DxButtonTypes } from 'devextreme-vue/button'
import DxTextBox from 'devextreme-vue/text-box'
import DxValidator, { DxRequiredRule } from 'devextreme-vue/validator'

function validate({ validationGroup }: DxButtonTypes.ClickEvent) {
  validationGroup?.validate()
}`,
  template: `
  <DxValidationGroup>
    <DxTextBox placeholder="姓名" :input-attr="{ 'aria-label': '姓名' }">
      <DxValidator><DxRequiredRule message="請輸入姓名" /></DxValidator>
    </DxTextBox>
    <DxTextBox placeholder="聯絡電話" :input-attr="{ 'aria-label': '聯絡電話' }">
      <DxValidator><DxRequiredRule message="請輸入聯絡電話" /></DxValidator>
    </DxTextBox>
    <DxButton text="顯示驗證結果" @click="validate" />
    <DxValidationSummary />
  </DxValidationGroup>
`,
} satisfies StoryTemplateDefinition
