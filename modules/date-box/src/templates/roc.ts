import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'
import { dateBoxAttributes } from './basic'

export const rocDateBoxTemplate = {
  id: 'roc',
  title: '民國格式',
  attributes: { ...dateBoxAttributes, ':display-format': 'displayFormat' },
  scriptSetup: `
import { ref } from 'vue'
import { displayFormat } from './format/roc'

const value = ref(new Date(2026, 10, 26))
`,
  files: [{
    path: 'format/roc.ts',
    source: `import type { DxDisplayFormat } from 'devextreme-vue/date-box'

type DisplayFormat = Required<Pick<InstanceType<typeof DxDisplayFormat>['$props'], 'formatter' | 'parser'>>

export const displayFormat = {
  formatter(value) {
    const date = value instanceof Date ? value : new Date(value)
    const year = date.getFullYear() - 1911
    const era = year > 0 ? '民國' : '民國前'
    const rocYear = year > 0 ? year : 1 - year
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return \`\${era} \${rocYear}/\${month}/\${day}\`
  },
  parser(text) {
    const match = /^(民國前|民國)?\\s*(\\d+)\\/(\\d{1,2})\\/(\\d{1,2})$/.exec(text.trim())
    if (!match) return new Date(NaN)

    const [, era, yearText, monthText, dayText] = match
    const rocYear = Number(yearText)
    if (rocYear < 1) return new Date(NaN)

    const year = era === '民國前' ? 1912 - rocYear : 1911 + rocYear
    const month = Number(monthText)
    const day = Number(dayText)
    const date = new Date(0)
    date.setFullYear(year, month - 1, day)
    date.setHours(0, 0, 0, 0)

    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
      ? date
      : new Date(NaN)
  },
} satisfies DisplayFormat
`,
  }],
} satisfies StoryTemplateDefinition
