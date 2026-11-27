# DevExtreme Storybook

根目錄負責組裝 Nuxt 靜態網站。共用的 `@devextreme-storybook/storybook` 提供樣板生成、路由註冊、瀏覽器編輯器與預覽。加入並註冊元件模組後，首頁會列出可用的 stories。

## 開發與驗證

在根目錄執行以下指令。

```bash
pnpm install --frozen-lockfile
pnpm dev
pnpm typecheck
```

只檢查共用 Storybook 模組時，使用套件名稱篩選。

```bash
pnpm --filter @devextreme-storybook/storybook typecheck
```

## 產生與預覽

```bash
pnpm build
pnpm preview
```

部署 `.output/public` 即可。編輯、型別檢查、格式化和編譯都在瀏覽器執行。

參閱[模組撰寫規範](modules/storybook/README.md)新增元件專案或樣板。
