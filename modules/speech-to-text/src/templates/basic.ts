import type { StoryTemplateDefinition } from '@devextreme-storybook/storybook'

export const basicTemplate = {
  id: 'basic',
  title: '基本範例',
  scriptSetup: `import { ref } from 'vue'
import type { DxSpeechToTextTypes } from 'devextreme-vue/speech-to-text'

const text = ref('')

function showResult({ event }: DxSpeechToTextTypes.ResultEvent) {
  if (!('results' in event) || !('resultIndex' in event) || typeof event.resultIndex !== 'number') return
  if (!event.results || typeof event.results !== 'object') return

  const result: unknown = Reflect.get(event.results, event.resultIndex)
  if (!result || typeof result !== 'object' || !(0 in result)) return

  const choice = result[0]
  if (choice && typeof choice === 'object' && 'transcript' in choice && typeof choice.transcript === 'string') {
    text.value = choice.transcript
  }
}`,
  template: `
  <div>
    <DxSpeechToText
      start-text="開始錄音"
      stop-text="停止錄音"
      :speech-recognition-config="{ lang: 'zh-TW' }"
      @result="showResult"
      @error="text = '語音辨識無法啟動，請確認瀏覽器及麥克風權限。'"
    />
    <p aria-live="polite">{{ text || '請允許麥克風權限後開始錄音。' }}</p>
  </div>
`,
} satisfies StoryTemplateDefinition
