import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const dateBoxSlotTemplate = {
  id: 'slot',
  title: '自訂下拉按鈕 slot',
  scriptSetup: `
import { ref } from 'vue'
import type { DropDownButtonTemplateData } from 'devextreme/ui/date_box'

const value = ref(new Date(2026, 10, 26))

function buttonTitle(data: DropDownButtonTemplateData) {
  return data.text || '選擇日期'
}
`,
  template: `
  <DxDateBox
    v-model:value="value"
    drop-down-button-template="calendar-button"
    :input-attr="{ 'aria-label': 'DateBox 預覽' }"
  >
    <template #calendar-button="{ data }">
      <span class="calendar-button" :title="buttonTitle(data)">曆 ▾</span>
    </template>
  </DxDateBox>
`,
  styles: [{
    scoped: true,
    source: `
.calendar-button {
  color: #244dc5;
  font-weight: 650;
}
`,
  }],
} satisfies StoryTemplateDefinition
