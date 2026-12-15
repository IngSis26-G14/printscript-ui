import {sessionEnding} from '../utils/logout.ts'
import {useEffect, useRef, useState} from 'react'
import {useAuth0} from '@auth0/auth0-react'
import {decodeExecutionEvent, executionUrl, isValidInput} from '../types/ExecutionEvent.ts'
import type {ExecutionCommand, TerminalType, ProgressiveTestResult} from '../types/ExecutionEvent.ts'

type Phase = 'idle' | 'connecting' | 'running' | 'waiting' | 'cancelling' |
  'completed' | 'failed' | 'cancelled' | 'timed_out'

type Session = {
  socket: WebSocket | null
  ready: boolean
  pending: number | null
  cancelling: boolean
  timer: ReturnType<typeof setTimeout> | null
}

const terminalPhase: Record<TerminalType, Phase> = {
  COMPLETED: 'completed', FAILED: 'failed', CANCELLED: 'cancelled', TIMED_OUT: 'timed_out',
}

function dispose(session: Session) {
  if (session.timer !== null) clearTimeout(session.timer)
  session.timer = null
  const socket = session.socket
  if (socket) {
    socket.onopen = socket.onmessage = socket.onerror = socket.onclose = null
    if (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING) {
      socket.close()
    }
  }
}

export function useSnippetExecution(snippetId: string) {
  const {getAccessTokenSilently} = useAuth0()
  const active = useRef<Session | null>(null)
  const [phase, setPhase] = useState<Phase>('idle')
  const [output, setOutput] = useState<string[]>([])
  const [pending, setPending] = useState<number | null>(null)
  const [message, setMessage] = useState('')
  const [testId, setTestId] = useState<string | null>(null)
  const [result, setResult] = useState<ProgressiveTestResult | null>(null)

  // The component is keyed by snippet ID. Dispose on unmount, including StrictMode cleanup.
  useEffect(() => {
    const disconnect = () => {
      const session = active.current
      active.current = null
      if (session) dispose(session)
    }
    window.addEventListener('pagehide', disconnect)
    window.addEventListener(sessionEnding, disconnect)
    return () => {
      window.removeEventListener('pagehide', disconnect)
      window.removeEventListener(sessionEnding, disconnect)
      disconnect()
    }
  }, [])

  const finish = (session: Session, next: Phase, text: string) => {
    if (active.current !== session) return
    active.current = null
    dispose(session)
    setPending(null)
    setPhase(next)
    setMessage(text)
  }

  const send = (session: Session, command: ExecutionCommand) => {
    if (active.current !== session || session.socket?.readyState !== WebSocket.OPEN) {
      return false
    }
    try {
      session.socket.send(JSON.stringify(command))
      return true
    } catch {
      finish(session, 'failed', 'Unable to send execution command.')
      return false
    }
  }

  const start = async (storedTestId?: string) => {
    if (!snippetId || active.current) return
    const session: Session = {socket: null, ready: false, pending: null, cancelling: false, timer: null}
    active.current = session
    setTestId(storedTestId ?? null)
    setResult(null)
    setOutput([])
    setPending(null)
    setMessage('')
    setPhase('connecting')
    session.timer = setTimeout(() => finish(session, 'failed', 'Connection or authentication timed out.'), 20000)
    try {
      const accessToken = await getAccessTokenSilently()
      if (active.current !== session) return
      const socket = new WebSocket(executionUrl(window.location.origin))
      session.socket = socket
      socket.onopen = () => {
        const command: ExecutionCommand = storedTestId
          ? {type: 'START_TEST', snippetId, testId: storedTestId, accessToken}
          : {type: 'START', snippetId, accessToken}
        if (!send(session, command)) return
        if (session.timer !== null) clearTimeout(session.timer)
        session.timer = null
        setPhase('running')
      }
      socket.onmessage = event => {
        if (active.current !== session) return
        try {
          const data = decodeExecutionEvent(event.data)
          switch (data.type) {
            case 'OUTPUT':
              session.ready = true
              setOutput(previous => [...previous, data.text])
              break
            case 'TEST_RESULT':
              if (!storedTestId || data.result.testId !== storedTestId) {
                throw new Error('Unexpected test result')
              }
              setResult(data.result)
              finish(session, 'completed', data.result.status === 'passed' ? 'Test passed.' : 'Test failed.')
              break
            case 'INPUT_REQUIRED':
              if (storedTestId) throw new Error('Unexpected manual input request during test')
              session.ready = true
              if (session.cancelling) break
              session.pending = data.requestId
              setOutput(previous => [...previous, data.text])
              setPending(data.requestId)
              setPhase('waiting')
              break
            default:
              if (storedTestId && data.type === 'COMPLETED') throw new Error('Missing test result')
              finish(session, terminalPhase[data.type],
                [data.text, ...data.errors].filter(Boolean).join('\n') ||
                ({COMPLETED: 'Execution completed.', FAILED: 'Execution failed.',
                  CANCELLED: 'Execution cancelled.', TIMED_OUT: 'Execution timed out.'})[data.type])
          }
        } catch {
          finish(session, 'failed', 'Invalid message received from execution server.')
        }
      }
      socket.onerror = () => finish(session, 'failed', 'WebSocket connection failed.')
      socket.onclose = () => finish(session, 'failed', 'Connection closed before a terminal result.')
    } catch {
      finish(session, 'failed', 'Could not authenticate or open execution connection.')
    }
  }

  const submitInput = (value: string): boolean => {
    const session = active.current
    if (!session || session.cancelling || session.pending === null || !isValidInput(value)) return false
    const requestId = session.pending
    if (!send(session, {type: 'INPUT', requestId, value})) return false
    session.pending = null
    setPending(null)
    setOutput(previous => [...previous, '> ' + value])
    setPhase('running')
    return true
  }

  const cancel = () => {
    const session = active.current
    if (!session || session.cancelling) return
    // The protocol has no READY acknowledgement. Before the first server event,
    // disconnect instead of sending CANCEL during the backend initialization phase.
    if (!session.ready) {
      finish(session, 'cancelled', 'Execution connection cancelled.')
      return
    }
    session.cancelling = true
    session.pending = null
    setPending(null)
    setPhase('cancelling')
    if (send(session, {type: 'CANCEL'})) {
      session.timer = setTimeout(() => finish(session, 'cancelled', 'Execution connection closed.'), 5000)
    } else if (active.current === session) {
      finish(session, 'cancelled', 'Execution connection closed.')
    }
  }

  const busy = phase === 'connecting' || phase === 'running' || phase === 'waiting' || phase === 'cancelling'
  return {phase, output, pending, message, busy, start, submitInput, cancel, testId, result}
}
