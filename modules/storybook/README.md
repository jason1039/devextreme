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

樣板由 Nuxt 在載入模組時生成。若在本機修改 `src/templates/` 裡的原始檔，重新啟動 `pnpm dev` 即可載入新樣板。

## 草稿編譯與套件範圍

Storybook 在瀏覽器的 Web Worker 啟動 QuickJS WASM，執行 Vue SFC 與 CSS 編譯、TypeScript 轉譯與型別推斷，以及草稿匯入解析。單檔與多檔草稿都交給 Rollup 的瀏覽器版打包，JavaScript 語法解析使用 WASM。瀏覽器再載入白名單中的套件，執行 Vue 預覽。

在工具列開啟「可用套件」即可搜尋允許的匯入路徑。把需要的路徑寫進草稿的 `import`，例如 `import { config } from 'devextreme/common'`。拿掉匯入後，重新套用即更新草稿的依賴。標為「型別專用」的路徑可搭配 `import type` 使用。

執行期允許 `vue`、`devextreme-vue`、已註冊元件的入口，以及共用模組 `allowedExtraImports` 列出的額外路徑。型別專用清單包含已安裝且有宣告檔的元件 `devextreme/ui/` 入口，以及 `devextreme/common/core/localization`。預覽、型別檢查與工具列使用共用模組產生的清單。

## WebMCP 工具

開啟元件的 Storybook 頁面後，Workbench 使用 VueUse `useWebMCP()` 註冊下列工具。ChatGPT 浮窗會直接執行目前頁面已註冊的 Storybook 工具。工具操作目前樣板的瀏覽器草稿，其中的路徑以草稿根目錄為準，例如 `/Story.vue`。回覆進行中可按 **停止**，中止後續請求和工具呼叫。 [VueUse `useWebMCP` 文件](https://vueuse.org/core/usewebmcp/)

| 工具 | 參數 | 行為與回傳 |
| --- | --- | --- |
| `storybook_create_file` | `path`，選填 `content` | 建立並開啟檔案，回傳新路徑與目前開啟的檔案。省略 `content` 時使用預設內容。 |
| `storybook_delete_file` | `path` | 刪除一個檔案，回傳刪除路徑和剩餘的編輯焦點。入口檔受保護。 |
| `storybook_list_files` | 無 | 回傳檔案與資料夾路徑、入口和目前開啟的檔案。 |
| `storybook_edit_file` | `path`、`content` | 依路徑替換整份內容，回傳 `changed`。 |
| `storybook_get_active_file` | 無 | 取得目前開啟檔案的路徑。 |
| `storybook_open_file` | `path` | 切換編輯器到已存在的草稿檔案。 |
| `storybook_update_active_file` | `path`、`content` | 替換目前開啟檔案的內容。若使用者已切換檔案，工具會要求重新取得編輯狀態。 |
| `storybook_check_active_file` | 無 | 檢查目前開啟的檔案，回傳 `hasErrors`、診斷類型、訊息及可用的來源範圍。 |
| `storybook_get_active_content` | 選填 `offset`、`limit` | 取得目前檔案的草稿文字、長度與下一頁位移。 |
| `storybook_transpile_file` | `path`，選填 `offset`、`limit` | 使用 Workbench 的語言服務將既有 `.ts` 檔案轉譯成 JavaScript，回傳分頁程式碼。 |
| `storybook_check_build` | 無 | 檢查診斷、編譯 Vue SFC、轉譯 TypeScript、解析匯入並打包多檔案草稿。回傳失敗階段與診斷，或成功後的 JS、CSS 位元組數。此工具只產生編譯結果。 |
| `storybook_apply_preview` | 選填 `format`，預設 `true` | 執行與「套用」按鈕相同的流程，更新並執行預覽。回傳 `applied`、`failed`、`busy`、`unavailable` 或 `stale`。 |

分頁工具使用 UTF-16 位移，`limit` 預設為 3,000，`nextOffset` 為 `null` 時表示讀完。診斷或轉譯結果的 `current` 表示執行結束時檢查的草稿仍是目前版本。套用回傳 `stale` 時，請以當前草稿重新執行工具。

## 驗證

```bash
pnpm build
pnpm preview
```

從 `preview` 回報的網址開啟元件頁面，載入樣板並按「套用」。多檔案樣板也要確認檔案總管能開啟額外檔案，修改後可重新預覽。
