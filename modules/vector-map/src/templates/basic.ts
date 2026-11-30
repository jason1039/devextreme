import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `const area = {
  type: 'FeatureCollection',
  features: [{
    type: 'Feature',
    properties: { name: '示意區域' },
    geometry: {
      type: 'Polygon',
      coordinates: [[[120, 23], [121, 23], [122, 25], [121, 25], [120, 23]]],
    },
  }],
}
const layers = [{ dataSource: area, color: '#2563eb', hoverEnabled: true }]`,
  template: `
  <DxVectorMap :layers="layers" :bounds="[119, 26, 123, 22]" :size="{ height: 240 }" />
`,
} satisfies StoryTemplateDefinition
