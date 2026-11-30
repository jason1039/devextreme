import { createRemoteJWKSet, jwtVerify } from 'jose'
import { isRecord, type ChatModel, type ChatSession } from '#shared/chatgpt'

const issuer = 'https://auth.openai.com'
export const chatgptApiResource = 'https://api.openai.com/v1'
const planScope = 'chatgpt.tokens.use.direct'
const pendingKey = 'devextreme-chatgpt-login'
const hostKey = 'devextreme-chatgpt-host'
const callbackKeys = ['code', 'state', 'client_id', 'scope', 'error', 'error_description']

type Credentials = { token: string, refreshToken?: string, expires: number, planEnabled: boolean }
type Profile = { clientId: string, subject: string, account: string }

export class ChatgptError extends Error {}

export function supportsLocalChatgpt() {
  return location.protocol === 'http:' && location.hostname === '127.0.0.1' && window.isSecureContext
}

function base64Url(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
}

function randomValue() {
  return base64Url(crypto.getRandomValues(new Uint8Array(32)))
}

async function requestTokens(form: Record<string, string>) {
  const response = await fetch(`${issuer}/api/accounts/oauth/token`, {
    method: 'POST', credentials: 'omit', redirect: 'error',
    body: new URLSearchParams({ ...form, resource: chatgptApiResource }), signal: AbortSignal.timeout(15_000),
  })
  if (!response.ok) throw new ChatgptError('ChatGPT 授權未完成，請重新登入。')
  const payload: unknown = await response.json()
  if (!isRecord(payload)) throw new ChatgptError('ChatGPT 回傳的授權資料不完整。')
  return payload
}

function readCredentials(payload: Record<string, unknown>, previous?: Credentials): Credentials {
  if (typeof payload.access_token !== 'string' || !payload.access_token ||
      typeof payload.expires_in !== 'number' || !Number.isFinite(payload.expires_in) || payload.expires_in <= 0) {
    throw new ChatgptError('ChatGPT 回傳的授權資料不完整。')
  }
  return {
    token: payload.access_token,
    refreshToken: typeof payload.refresh_token === 'string' ? payload.refresh_token : previous?.refreshToken,
    expires: Date.now() + payload.expires_in * 1000,
    planEnabled: typeof payload.scope === 'string'
      ? payload.scope.split(/\s+/).includes(planScope)
      : previous?.planEnabled ?? false,
  }
}

export function createLocalChatgpt(baseURL: string, apiBase: string) {
  let profile: Profile | undefined
  let credentials: Credentials | undefined
  let signingKeys: ReturnType<typeof createRemoteJWKSet> | undefined

  const appUrl = (path: string) => new URL(path, new URL(baseURL, location.origin))

  function callbackRedirectUri() {
    const { protocol, hostname, port, pathname } = appUrl('chatgpt/')
    // The OpenAI loopback redirect requires an explicit port. URL omits the default HTTP port.
    return `${protocol}//${hostname}:${port || '80'}${pathname}`
  }

  function jwks() {
    signingKeys ??= createRemoteJWKSet(appUrl('chatgpt-auth/jwks.json'))
    return signingKeys
  }

  async function signIn() {
    if (!supportsLocalChatgpt()) throw new ChatgptError('ChatGPT 登入目前只支援本機 127.0.0.1 預覽。')
    const keys = jwks()
    await keys.reload().catch(() => {})
    if (!keys.jwks()?.keys.length) {
      throw new ChatgptError('靜態產物缺少 ChatGPT 驗證公鑰，請重新執行 pnpm generate。')
    }
    const hostId = localStorage.getItem(hostKey) ?? `urn:uuid:${crypto.randomUUID()}`
    localStorage.setItem(hostKey, hostId)
    const redirectUri = callbackRedirectUri()
    const state = randomValue()
    const nonce = randomValue()
    const verifier = randomValue()
    const challenge = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
    sessionStorage.setItem(pendingKey, JSON.stringify({
      state, nonce, verifier, redirectUri, expires: Date.now() + 10 * 60_000,
      clientId: profile?.clientId, subject: profile?.subject,
    }))

    const url = new URL('/api/accounts/authorize', issuer)
    url.search = new URLSearchParams({
      client_id: profile?.clientId ?? 'dynamic_agent_client',
      ext_agent_host_id: hostId,
      response_type: 'code',
      redirect_uri: redirectUri,
      scope: `openid profile email offline_access resource.invoke ${planScope}`,
      resource: chatgptApiResource, state, nonce, code_challenge_method: 'S256',
      code_challenge: base64Url(new Uint8Array(challenge)),
    }).toString()
    if (!profile) url.searchParams.set('agent_name_hint', 'DevExtreme Storybook Chat')
    location.assign(url.href)
  }

  async function readLogin(): Promise<ChatSession> {
    const url = new URL(location.href)
    const callbackPath = appUrl('chatgpt').pathname
    if (url.pathname !== callbackPath && url.pathname !== `${callbackPath}/`) return { kind: 'signed-out' }
    if (!url.searchParams.has('code') && !url.searchParams.has('error')) return { kind: 'signed-out' }
    const callback = new URLSearchParams(url.search)
    for (const key of callbackKeys) url.searchParams.delete(key)
    history.replaceState(history.state, '', url.href)
    if (!supportsLocalChatgpt()) return { kind: 'signed-out' }

    const stored = sessionStorage.getItem(pendingKey)
    sessionStorage.removeItem(pendingKey)
    const pending: unknown = stored ? JSON.parse(stored) : null
    if (!isRecord(pending) || typeof pending.state !== 'string' || callback.get('state') !== pending.state ||
        typeof pending.expires !== 'number' || pending.expires <= Date.now() ||
        typeof pending.verifier !== 'string' || typeof pending.nonce !== 'string' ||
        pending.redirectUri !== callbackRedirectUri()) {
      throw new ChatgptError('登入請求已過期，請重新登入。')
    }
    if (callback.get('error') === 'access_denied') throw new ChatgptError('已取消登入。')

    const code = callback.get('code')
    const clientId = callback.get('client_id') ?? pending.clientId
    if (!code || callback.has('error') || typeof clientId !== 'string' || !/^oaiapp_[A-Za-z0-9_-]+$/.test(clientId) ||
        (pending.clientId && clientId !== pending.clientId)) {
      throw new ChatgptError('ChatGPT 登入未完成，請重新登入。')
    }

    const payload = await requestTokens({
      grant_type: 'authorization_code', client_id: clientId, code,
      code_verifier: pending.verifier, redirect_uri: pending.redirectUri,
    })
    if (typeof payload.id_token !== 'string') throw new ChatgptError('ChatGPT 未提供帳號驗證資料。')
    const { payload: identity } = await jwtVerify(payload.id_token, jwks(), {
      issuer, audience: clientId, requiredClaims: ['exp', 'sub', 'nonce'],
    }).catch(() => {
      throw new ChatgptError('無法驗證 ChatGPT 回傳的帳號。請重新執行 pnpm generate 更新驗證公鑰後再試。')
    })
    if (identity.nonce !== pending.nonce || !identity.sub || (pending.subject && identity.sub !== pending.subject)) {
      throw new ChatgptError('無法確認 ChatGPT 帳號，請重新登入。')
    }

    credentials = readCredentials(payload)
    const account = typeof identity.email === 'string' ? identity.email
      : typeof identity.name === 'string' ? identity.name : 'ChatGPT'
    profile = { clientId, subject: identity.sub, account }
    return { kind: 'connected', account, planEnabled: credentials.planEnabled }
  }

  async function accessToken() {
    if (!credentials?.planEnabled || !profile) throw new ChatgptError('請登入並授權使用你的 ChatGPT 方案。')
    if (credentials.expires > Date.now() + 60_000) return credentials.token
    if (!credentials.refreshToken) throw new ChatgptError('ChatGPT 登入已失效，請重新登入。')

    const payload = await requestTokens({
      grant_type: 'refresh_token', client_id: profile.clientId, refresh_token: credentials.refreshToken,
    })
    credentials = readCredentials(payload, credentials)
    if (!credentials.planEnabled) throw new ChatgptError('請重新登入並授權使用你的 ChatGPT 方案。')
    return credentials.token
  }

  async function listModels(): Promise<ChatModel[]> {
    const response = await fetch(`${apiBase}/models`, {
      credentials: 'omit', redirect: 'error', headers: { Authorization: `Bearer ${await accessToken()}` },
      signal: AbortSignal.timeout(15_000),
    })
    if (!response.ok) throw new ChatgptError('無法取得帳號可使用的模型，請重新登入。')
    const data: unknown = await response.json()
    if (!isRecord(data) || !Array.isArray(data.models)) throw new ChatgptError('無法讀取可使用的模型。')
    return data.models.filter(isRecord).flatMap(model => model.visibility === 'list' &&
      typeof model.slug === 'string' && typeof model.display_name === 'string'
      ? [{ id: model.slug, name: model.display_name }] : [])
  }

  async function signOut() {
    const clientId = profile?.clientId
    const refreshToken = credentials?.refreshToken
    profile = undefined
    credentials = undefined
    if (!clientId || !refreshToken) return true

    try {
      const response = await fetch(`${issuer}/api/accounts/oauth/revoke`, {
        method: 'POST', credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(8_000),
        body: new URLSearchParams({ token: refreshToken, token_type_hint: 'refresh_token', client_id: clientId }),
      })
      return response.ok
    } catch {
      return false
    }
  }

  return { signIn, readLogin, accessToken, listModels, signOut }
}
