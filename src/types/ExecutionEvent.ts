export type ExecutionCommand =
  | {type: 'START'; accessToken: string; snippetId: string}
  | {type: 'START_TEST'; accessToken: string; snippetId: string; testId: string}
  | {type: 'INPUT'; requestId: number; value: string}
  | {type: 'CANCEL'}

export type TerminalType = 'COMPLETED' | 'FAILED' | 'CANCELLED' | 'TIMED_OUT'

export type ProgressiveTestResult = {
  testId: string
  status: 'passed' | 'failed'
  actualOutput: string[]
  expectedOutput: string[]
  errors: string[]
  durationMs: number
  logId: string
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(item => typeof item === 'string')
}

export type ExecutionEvent =
  | {type: 'TEST_RESULT'; result: ProgressiveTestResult}
  | {type: 'OUTPUT'; text: string}
  | {type: 'INPUT_REQUIRED'; requestId: number; text: string}
  | {type: TerminalType; text?: string; errors: string[]}

export function executionUrl(origin: string): string {
  const url = new URL('/ws/snippets/execution', origin)
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('Unsupported application protocol')
  }
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
  return url.toString()
}

export function decodeExecutionEvent(raw: unknown): ExecutionEvent {
  if (typeof raw !== 'string') throw new Error('Invalid execution message')
  const data: unknown = JSON.parse(raw)
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Invalid execution message')
  }
  const event = data as Record<string, unknown>
  switch (event.type) {
    case 'OUTPUT':
      if (typeof event.text !== 'string') break
      return {type: 'OUTPUT', text: event.text}
    case 'INPUT_REQUIRED':
      if (typeof event.requestId !== 'number' ||
          !Number.isSafeInteger(event.requestId) || event.requestId <= 0 ||
          typeof event.text !== 'string') break
      return {type: 'INPUT_REQUIRED', requestId: event.requestId, text: event.text}
    case 'TEST_RESULT': {
      const raw = event.result
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) break
      const r = raw as Record<string, unknown>
      if (typeof r.testId !== 'string' || !r.testId ||
          typeof r.logId !== 'string' || !r.logId ||
          (r.status !== 'passed' && r.status !== 'failed') ||
          !isStringArray(r.actualOutput) || !isStringArray(r.expectedOutput) ||
          typeof r.durationMs !== 'number' || !Number.isSafeInteger(r.durationMs) || r.durationMs < 0 ||
          !Array.isArray(r.errors)) break
      const errors: string[] = []
      for (const error of r.errors) {
        if (!error || typeof error !== 'object' || typeof error.message !== 'string') {
          throw new Error('Invalid test error')
        }
        errors.push(error.message)
      }
      return {type: 'TEST_RESULT', result: {testId: r.testId, logId: r.logId,
        status: r.status, actualOutput: r.actualOutput, expectedOutput: r.expectedOutput,
        errors, durationMs: r.durationMs}}
    }
    case 'COMPLETED':
    case 'FAILED':
    case 'CANCELLED':
    case 'TIMED_OUT': {
      const errors = Array.isArray(event.errors) ? event.errors.flatMap(error =>
        error && typeof error === 'object' && typeof error.message === 'string'
          ? [error.message] : []) : []
      return {type: event.type, text: typeof event.text === 'string' ? event.text : undefined, errors}
    }
  }
  throw new Error('Unexpected execution event')
}

export function isValidInput(value: string): boolean {
  return value.length <= 4096 && !/[\r\n]/.test(value)
}
