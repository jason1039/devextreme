import { defineStorybookComponent } from '@devextreme-storybook/storybook'
import componentPackage from '../package.json'
import { dateBoxTemplates } from './templates'

export default defineStorybookComponent(componentPackage, { templates: dateBoxTemplates })
