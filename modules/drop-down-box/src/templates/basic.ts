import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { ref } from 'vue'
import DxList from 'devextreme-vue/list'

const opened = ref(false)
const value = ref<number | null>(null)
const offices = [{ id: 1, name: '台北' }, { id: 2, name: '台中' }, { id: 3, name: '高雄' }]`,
  template: `
  <DxDropDownBox
    v-model:value="value"
    v-model:opened="opened"
    :data-source="offices"
    value-expr="id"
    display-expr="name"
    placeholder="選擇辦公室"
    :input-attr="{ 'aria-label': '辦公室' }"
    content-template="choices"
  >
    <template #choices>
      <DxList
        :items="offices"
        display-expr="name"
        @item-click="value = $event.itemData.id; opened = false"
      />
    </template>
  </DxDropDownBox>
`,
} satisfies StoryTemplateDefinition
