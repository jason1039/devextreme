import type { StoryTemplateDefinitions } from '@devextreme-storybook/storybook'
import { basicDateBoxTemplates } from './basic'
import { rocDateBoxTemplate } from './roc'
import { dateBoxSlotTemplate } from './slot'

export const dateBoxTemplates = [
  ...basicDateBoxTemplates,
  rocDateBoxTemplate,
  dateBoxSlotTemplate,
] satisfies StoryTemplateDefinitions
