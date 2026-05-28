import { GenerateRequest } from './types'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'

export async function generateStream(
  req: GenerateRequest,
  onText: (text: string) => void,
  onDone: () => void,
  onError: (msg: string) => void
) {
  try {
    const res = await fetch(`${BASE_URL}/api/step/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
    })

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
  } catch (e: unknown) {
    onError(e instanceof Error ? e.message : '网络错误')
  }
}
