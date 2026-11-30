import { defineStorybookComponent } from '@devextreme-storybook/storybook'
import componentPackage from '../package.json'
import { basicTemplate } from './templates/basic'

export default defineStorybookComponent(componentPackage, {
  templates: [basicTemplate],
  imports: ['devextreme/ui/pivot_grid/data_source'],
})
