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

IIS 若將站台掛在 `/devextreme/`，在產生靜態檔前設定 `NUXT_APP_BASE_URL=/devextreme/` 和 `NUXT_PUBLIC_CHATGPT_IIS_PROXY=true`。發布時將 `deploy/iis/web.config` 放在靜態檔根目錄。IIS 的 URL Rewrite 和 ARR 會將同來源的模型與對話請求轉送至 OpenAI。

參閱[模組撰寫規範](modules/storybook/README.md)新增元件專案或樣板。

## ChatGPT 對話與 WebMCP

點選頁面右下角的 **ChatGPT** 按鈕開啟浮窗。點選標題列的縮小按鈕，或在浮窗內按 `Esc`，即可收回浮窗。縮小和切換 Storybook 頁面時會保留對話。

用 `pnpm generate` 產生靜態檔，再執行 `pnpm preview --host 127.0.0.1`。以 `http://127.0.0.1:<port>/chatgpt` 直接展開浮窗，並用 **Continue with ChatGPT** 測試本機授權。需要支援此整合的 ChatGPT 帳號及方案。正式網址上的 ChatGPT 登入須依 OpenAI 的網站整合流程申請與註冊。 [OpenAI 網站登入](https://developers.openai.com/siwc/website) · [本機工具授權](https://developers.openai.com/siwc/token-sharing-open-source/sign-in)

OAuth 回呼由靜態頁處理。編譯時會從 OpenAI 取得帳號驗證公鑰，輸出成靜態 JSON。OpenAI 更換公鑰後請重新執行 `pnpm generate`。權杖和對話留在目前頁面的記憶體，重新整理後需重新登入。要檢查應用程式的型別，執行 `pnpm chat:typecheck`。

模型清單和對話請求由瀏覽器直接送往 OpenAI。若模型清單因連線或 CORS 問題而無法讀取，浮窗會保留已登入狀態。你可以重新載入清單，或在 **模型 ID** 輸入帳號可用的模型，再送出訊息。

### 連接工具頁面

浮窗使用 VueUse 偵測 WebMCP 支援並管理工具清單變更監聽，再透過 Chrome 的 `getTools()` 和 `executeTool()` 探索及呼叫工具。VueUse 的 `useWebMCP` 提供工具註冊。 [VueUse useWebMCP](https://vueuse.org/core/usewebmcp/) · [Chrome WebMCP API](https://developer.chrome.com/docs/ai/webmcp/imperative-api)

1. 使用提供 `document.modelContext.getTools()` 和 `executeTool()` 的瀏覽器，展開 **WebMCP 工具**。
2. 輸入註冊 WebMCP 工具的頁面網址，點 **連接工具頁面**。跨來源工具頁由 HTTPS 提供，需允許被嵌入，並在註冊工具的 `exposedTo` 列出對話頁的完整來源，例如 `http://127.0.0.1:3000`。本頁透過 iframe 的 `allow="tools"` 委派權限。
3. 工具出現在清單後，輸入需要該工具的問題。模型會收到工具描述及參數結構。瀏覽器執行工具並把結果送回模型。執行可能改變資料的工具前，畫面會顯示名稱及參數供確認。

**工具頁面網址**指會在瀏覽器註冊工具的頁面。工具查找與執行遵循瀏覽器的來源和框架規則。[Chrome WebMCP API](https://developer.chrome.com/docs/ai/webmcp/imperative-api)
