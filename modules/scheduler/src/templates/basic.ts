import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `const currentDate = new Date(2026, 10, 26)
const appointments = [
  { text: '需求會議', startDate: new Date(2026, 10, 26, 9), endDate: new Date(2026, 10, 26, 10) },
  { text: '版本驗收', startDate: new Date(2026, 10, 26, 11), endDate: new Date(2026, 10, 26, 12) },
]`,
  template: `
  <DxScheduler
    :data-source="appointments"
    :current-date="currentDate"
    :views="['day', 'week']"
    current-view="day"
    :start-day-hour="9"
    :end-day-hour="15"
    :height="350"
  />
`,
} satisfies StoryTemplateDefinition
