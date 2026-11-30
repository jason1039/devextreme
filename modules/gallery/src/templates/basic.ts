import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `const slides = [
  { title: '台北', color: '#dbeafe' },
  { title: '台中', color: '#dcfce7' },
  { title: '高雄', color: '#fef3c7' },
]`,
  template: `
  <DxGallery :items="slides" :height="165" :show-nav-buttons="true">
    <template #item="{ data }">
      <div :style="{ background: data.color, padding: '52px 0', fontSize: '24px' }">{{ data.title }}</div>
    </template>
  </DxGallery>
`,
} satisfies StoryTemplateDefinition
