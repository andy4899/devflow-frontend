import { GenerateRequest } from './types'
import { getToken, clearAuth } from './auth'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'

function authHeaders(): Record<string, string> {
  const token = getToken()
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export class AuthError extends Error {}
export class UsageLimitError extends Error {}

export async function login(email: string, password: string) {
  const res = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  const body = await res.json()
  if (!res.ok) throw new Error(body.message || '登录失败')
  return body.data as { token: string; userId: number; email: string; plan: string }
}

export async function register(email: string, password: string) {
  const res = await fetch(`${BASE_URL}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  const body = await res.json()
  if (!res.ok) throw new Error(body.message || '注册失败')
}

export async function fetchUserInfo() {
  const res = await fetch(`${BASE_URL}/api/user/me`, {
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
  })
  if (res.status === 401) { clearAuth(); throw new AuthError('未登录') }
  const body = await res.json()
  return body.data as { userId: number; email: string; plan: string; genCount: number; remaining: number }
}

export async function writeFiles(targetDir: string, content: string) {
  const res = await fetch(`${BASE_URL}/api/files/write`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ targetDir, content }),
  })
  const body = await res.json()
  if (!res.ok) throw new Error(body.message || '写入失败')
  return body.data as { written: string[]; failed: string[]; total: number }
}

export async function generateStream(
  req: GenerateRequest & { modifyRequest?: string },
  onText: (text: string) => void,
  onDone: () => void,
  onError: (msg: string) => void,
) {
  try {
    const res = await fetch(`${BASE_URL}/api/step/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify(req),
    })

    if (res.status === 401) {
      clearAuth()
      throw new AuthError('登录已过期，请重新登录')
    }
    if (res.status === 402) {
      const body = await res.json().catch(() => ({}))
      throw new UsageLimitError(body.message || '免费次数已用完')
    }
    if (!res.ok) {
      const body = await res.json().catch(() => ({ message: res.statusText }))
      onError(body.message || `HTTP ${res.status}`)
      return
    }

    const reader = res.body?.getReader()
    if (!reader) { onError('无法读取响应流'); return }

    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''

      for (const line of lines) {
        if (!line.startsWith('data:')) continue
        const data = line.slice(5).trim()
        if (data === '[DONE]') { onDone(); return }
        try {
          const parsed = JSON.parse(data) as string
          onText(parsed)
        } catch {
          onText(data)
        }
      }
    }
    onDone()
  } catch (e) {
    if (e instanceof AuthError || e instanceof UsageLimitError) throw e
    onError(e instanceof Error ? e.message : '网络错误')
  }
}
