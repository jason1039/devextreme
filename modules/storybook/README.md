# 元件 Storybook 模組

一個元件模組對應一個頁面，頁面路徑使用模組名稱。共用 Storybook 模組負責生成 `Story.vue`、註冊路由，並提供檔案總管、編輯器與預覽。樣板生成於建置階段，載入後就是可編輯的虛擬專案檔案。

## 新增元件模組

1. 在 `modules/<name>/` 建立專案。在 `package.json` 將套件命名為 `@devextreme-storybook/<name>`，設定 `version` 和 `"type": "module"`，以 `"exports": "./src/module.ts"` 匯出模組，並在 `dependencies` 以 `workspace:^1.0.0` 依賴 `@devextreme-storybook/storybook`。
2. 在 `src/module.ts` 把自己的 `package.json` 傳入 `defineStorybookComponent`。模組名稱、版本和 `moduleDependencies` 的 Storybook 版本範圍會從這份設定讀取。將元件專用的樣板拆在 `src/templates/`。
3. 在根目錄的 `package.json` 新增 `"@devextreme-storybook/<name>": "workspace:*"`，再執行 `pnpm install`。根目錄的 Nuxt 設定會將同 scope 的套件依賴加入 `modules`。

共用 Storybook 的 `peerDependencies` 定義支援的 Nuxt 版本，元件模組沿用相同的 `meta.compatibility`。升級 DevExtreme 時，在根目錄的 `pnpm-workspace.yaml` 一起更新 `devextreme` 和 `devextreme-vue`。載入共用模組時會檢查主專案安裝的 `devextreme-vue` 是否與 `devextreme` 的版本一致。

## 基本樣板

在 `src/module.ts` 呼叫 `defineStorybookComponent`。共用模組會匯入目標 DevExtreme 元件並產生基本樣板。普通屬性使用字串，`:屬性名` 的值寫 Vue 表達式，布林屬性用 `true`。

```ts
import { defineStorybookComponent } from '@devextreme-storybook/storybook'
import componentPackage from '../package.json'

export default defineStorybookComponent(componentPackage, {
  attributes: { text: '按鈕', type: 'default' },
})
```

## 自訂樣板

在 `src/templates/index.ts` 匯出符合 `StoryTemplateDefinitions` 的樣板清單，再從 `src/module.ts` 傳入 `templates`。同一頁的樣板 ID 必須唯一，第一個樣板是初始範例。

```ts
import { defineStorybookComponent } from '@devextreme-storybook/storybook'
import componentPackage from '../package.json'
import { templates } from './templates'

export default defineStorybookComponent(componentPackage, { templates })
```

| 欄位 | 用途 |
| --- | --- |
| `id`、`title` | 樣板識別與選單名稱。 |
| `scriptSetup` | 放入生成的 `<script setup lang="ts">`，例如 `ref`、型別匯入或自訂方法。目標元件的預設匯入由共用模組加入。 |
| `attributes` | 由共用模組產生目標元件的標籤及屬性。 |
| `template` | 提供自己的 Vue 模板內容，適合 slot 或多個元件的組合。使用此欄位時，直接在模板中寫屬性。 |
| `styles` | 傳入 `{ source, scoped }` 的陣列，生成 CSS 樣式區塊。 |
| `files` | 傳入 `{ path, source }` 的陣列，加入額外檔案。使用相對路徑，例如 `utils/format.ts`。`Story.vue` 是共用模組生成的入口。 |

樣板若用到其他 DevExtreme 元件，在 `defineStorybookComponent` 的 `imports` 登記套件，並在 `scriptSetup` 匯入。

樣板由 Nuxt 在載入模組時生成。若在本機修改 `src/templates/` 裡的原始檔，重新啟動 `pnpm dev` 即可載入新樣板。

## 驗證

```bash
pnpm build
pnpm preview
```

從 `preview` 回報的網址開啟元件頁面，載入樣板並按「套用」。多檔案樣板也要確認檔案總管能開啟額外檔案，修改後可重新預覽。
