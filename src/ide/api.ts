export type Language = 'python' | 'javascript' | 'java' | 'c' | 'cpp'
export type RunResult = { exit_code: number | null; stdout: string; stderr: string; timed_out: boolean }
export type Context = { language: Language; file_name: string; code: string; selected_code: string; cursor_line: number; latest_output: string; lesson_goal: string }
import { accessToken } from './auth'

const base = import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '/api' : 'http://127.0.0.1:8000')

async function headers(): Promise<Record<string, string>> {
  const token = await accessToken()
  return { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }
}

async function assertOk(response: Response): Promise<void> {
  if (response.ok) return
  const body = await response.json().catch(() => ({}))
  throw new Error(body.detail || `Request failed (${response.status})`)
}

export async function runCode(language: Language, code: string, signal?: AbortSignal): Promise<RunResult> {
  const response = await fetch(`${base}/v1/runs`, { method: 'POST', headers: await headers(), body: JSON.stringify({ language, code }), signal })
  await assertOk(response)
  return response.json()
}

export async function submitLesson(language: Language, code: string, attemptId: string | null, signal?: AbortSignal): Promise<{ passed: boolean; result: RunResult }> {
  const response = await fetch(`${base}/v1/lessons/add-up-list/submit`, { method: 'POST', headers: await headers(), body: JSON.stringify({ language, code, attempt_id: attemptId }), signal })
  await assertOk(response)
  return response.json()
}

export async function startAttempt(language: Language): Promise<string> {
  const response = await fetch(`${base}/v1/learning/attempts`, { method: 'POST', headers: await headers(), body: JSON.stringify({ language }) })
  await assertOk(response)
  return (await response.json() as { attempt_id: string }).attempt_id
}

export async function recordHint(attemptId: string): Promise<void> {
  const response = await fetch(`${base}/v1/learning/attempts/${attemptId}/hints`, { method: 'POST', headers: await headers() })
  await assertOk(response)
}

export async function streamMentor(
  payload: { mode: string; message: string; hint_level: number; context: Context },
  onDelta: (text: string) => void,
  signal?: AbortSignal,
): Promise<string> {
  const response = await fetch(`${base}/v1/mentor/turns`, { method: 'POST', headers: await headers(), body: JSON.stringify(payload), signal })
  await assertOk(response)
  if (!response.body) throw new Error('Hippo response stream is unavailable')
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let full = ''
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const events = buffer.split('\n\n')
    buffer = events.pop() || ''
    for (const event of events) {
      const line = event.split('\n').find((part) => part.startsWith('data: '))
      if (!line) continue
      const data = JSON.parse(line.slice(6)) as { type: string; text?: string; message?: string }
      if (data.type === 'error') throw new Error(data.message || 'Hippo is unavailable')
      if (data.type === 'delta' && data.text) { full += data.text; onDelta(data.text) }
    }
  }
  return full
}

export async function loadDraft(language: Language): Promise<string | null> {
  const response = await fetch(`${base}/v1/drafts/${language}`, { headers: await headers() })
  await assertOk(response)
  const data = await response.json() as { code: string | null }
  return data.code
}

export async function saveDraft(language: Language, code: string): Promise<void> {
  const response = await fetch(`${base}/v1/drafts/${language}`, { method: 'PUT', headers: await headers(), body: JSON.stringify({ code }) })
  await assertOk(response)
}

export async function loadHistory(): Promise<{ question: string; response: string }[]> {
  const response = await fetch(`${base}/v1/mentor/history`, { headers: await headers() })
  await assertOk(response)
  return response.json()
}
