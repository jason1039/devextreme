import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { ref } from 'vue'

const draftKey = ref('')
const apiKey = ref('')
const taipei101: [number, number] = [25.0339, 121.5645]
const markers = [{ location: taipei101 }]`,
  template: `
  <div>
    <form @submit.prevent="apiKey = draftKey.trim()">
      <label>Google Maps Static API 金鑰 <input v-model="draftKey" type="password" required /></label>
      <button type="submit">載入台北 101 地圖</button>
    </form>
    <DxMap
      v-if="apiKey"
      :key="apiKey"
      provider="googleStatic"
      :api-key="apiKey"
      :center="taipei101"
      :markers="markers"
      :zoom="15"
      :height="260"
    />
  </div>
`,
} satisfies StoryTemplateDefinition
