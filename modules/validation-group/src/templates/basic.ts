import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { ref } from 'vue'
import DxTextBox from 'devextreme-vue/text-box'
import DxButton, { type DxButtonTypes } from 'devextreme-vue/button'
import DxValidator, { DxRequiredRule } from 'devextreme-vue/validator'

const status = ref('')
function validate({ validationGroup }: DxButtonTypes.ClickEvent) {
  status.value = validationGroup?.validate().isValid ? '資料已通過驗證' : '請填寫姓名與聯絡電話'
}`,
  template: `
  <DxValidationGroup style="display: grid; gap: 32px">
    <DxTextBox placeholder="姓名" value-change-event="input" :input-attr="{ 'aria-label': '姓名' }">
      <DxValidator><DxRequiredRule message="請輸入姓名" /></DxValidator>
    </DxTextBox>
    <DxTextBox placeholder="聯絡電話" value-change-event="input" :input-attr="{ 'aria-label': '聯絡電話' }">
      <DxValidator><DxRequiredRule message="請輸入聯絡電話" /></DxValidator>
    </DxTextBox>
    <DxButton text="驗證表單" style="justify-self: start" @click="validate" />
    <p v-if="status" role="status">{{ status }}</p>
  </DxValidationGroup>
`,
} satisfies StoryTemplateDefinition
