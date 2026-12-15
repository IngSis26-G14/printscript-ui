import {test} from 'node:test'
import assert from 'node:assert/strict'
import {decodeExecutionEvent, executionUrl, isValidInput} from '../src/types/ExecutionEvent.ts'

test('same-origin websocket URL and HTTPS upgrade', () => {
  assert.equal(executionUrl('http://localhost:3000'), 'ws://localhost:3000/ws/snippets/execution')
  assert.equal(executionUrl('https://example.com'), 'wss://example.com/ws/snippets/execution')
  assert.throws(() => executionUrl('file:///tmp/index.html'))
})
test('output preserves text including empty lines', () => {
  assert.deepEqual(decodeExecutionEvent('{"type":"OUTPUT","text":""}'), {type: 'OUTPUT', text: ''})
  assert.deepEqual(decodeExecutionEvent('{"type":"OUTPUT","text":"Hello"}'), {type: 'OUTPUT', text: 'Hello'})
})
test('prompt requires positive safe integer request ID and text', () => {
  assert.deepEqual(decodeExecutionEvent('{"type":"INPUT_REQUIRED","requestId":2,"text":"Name?"}'),
    {type: 'INPUT_REQUIRED', requestId: 2, text: 'Name?'})
  for (const id of [0, -1, 1.5, '2', null, 9007199254740992]) {
    assert.throws(() => decodeExecutionEvent(JSON.stringify({type: 'INPUT_REQUIRED', requestId: id, text: 'Name?'})))
  }
  assert.throws(() => decodeExecutionEvent('{"type":"INPUT_REQUIRED","requestId":1}'))
})
test('all terminal messages and error details', () => {
  for (const type of ['COMPLETED', 'FAILED', 'CANCELLED', 'TIMED_OUT']) {
    assert.deepEqual(decodeExecutionEvent(JSON.stringify({type, text: null, errors: []})), {type, text: undefined, errors: []})
  }
  assert.deepEqual(decodeExecutionEvent('{"type":"FAILED","text":"Failed","errors":[{"message":"Invalid input"}]}'),
    {type: 'FAILED', text: 'Failed', errors: ['Invalid input']})
})
test('unexpected or malformed messages rejected', () => {
  for (const value of ['not json', 'null', '[]', '{}', '{"type":"OUTPUT","text":42}', '{"type":"UNKNOWN"}', 1]) {
    assert.throws(() => decodeExecutionEvent(value))
  }
})
test('input bounds match backend and empty input is allowed', () => {
  assert.equal(isValidInput(''), true)
  assert.equal(isValidInput('x'.repeat(4096)), true)
  assert.equal(isValidInput('x'.repeat(4097)), false)
  assert.equal(isValidInput('a\nb'), false)
  assert.equal(isValidInput('a\rb'), false)
})


test('progressive test result preserves ordered output and persisted identity', () => {
  const result = {testId: 'test-id', status: 'passed', actualOutput: ['a', '', 'b'],
    expectedOutput: ['a', '', 'b'], errors: [], durationMs: 5, logId: 'log-id'}
  assert.deepEqual(decodeExecutionEvent(JSON.stringify({type: 'TEST_RESULT', result})),
    {type: 'TEST_RESULT', result})
  const failed = {...result, status: 'failed', errors: [{message: 'Runtime error'}]}
  assert.deepEqual(decodeExecutionEvent(JSON.stringify({type: 'TEST_RESULT', result: failed})).result.errors,
    ['Runtime error'])
})
test('malformed progressive test results are rejected', () => {
  const valid = {testId: 't', status: 'passed', actualOutput: [], expectedOutput: [], errors: [], durationMs: 0, logId: 'l'}
  for (const result of [null, {}, {...valid, status: 'success'}, {...valid, actualOutput: [3]},
    {...valid, expectedOutput: null}, {...valid, errors: [null]}, {...valid, durationMs: -1}, {...valid, logId: ''}]) {
    assert.throws(() => decodeExecutionEvent(JSON.stringify({type: 'TEST_RESULT', result})))
  }
})
