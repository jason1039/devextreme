import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  template: `
  <div>
    <button id="tooltip-target" type="button">訂單編號</button>
    <DxTooltip target="#tooltip-target" show-event="mouseenter focusin" hide-event="mouseleave focusout">
      <div>可在確認信中找到訂單編號。</div>
    </DxTooltip>
  </div>
`,
} satisfies StoryTemplateDefinition
