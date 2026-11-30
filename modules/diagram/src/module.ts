import { createRequire } from 'node:module'
import { defineStorybookComponent } from '@devextreme-storybook/storybook'
import componentPackage from '../package.json'
import { basicTemplate } from './templates/basic'

const require = createRequire(import.meta.url)

export default defineStorybookComponent(componentPackage, {
  templates: [basicTemplate],
  stylesheets: [require.resolve('devexpress-diagram/dist/dx-diagram.min.css')],
})
