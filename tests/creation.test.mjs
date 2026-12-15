import {test} from 'node:test'
import assert from 'node:assert/strict'
import {creationPayload, creationReceipt} from '../src/utils/snippet.ts'

test('creation preserves source and sends the selected language version and description', () => {
  const snippet = {name: 'demo', language: 'PrintScript', content: 'println(1);\n', extension: 'ps'}
  assert.deepEqual(creationPayload({...snippet, description: ' Example ', version: '1.0'}), {
    name: 'demo', languageName: 'PrintScript', code: snippet.content, description: 'Example', version: '1.0',
  })
  assert.equal(creationPayload(snippet).version, '1.1')
})

test('created snippets need only an ID', () => {
  assert.deepEqual(creationReceipt(201, {id: 'abc'}), {id: 'abc'})
})

test('pending registration stays distinguishable from active ownership', () => {
  const pending = {id: 'abc', status: 'PENDING_REGISTRATION'}
  assert.deepEqual(creationReceipt(202, pending), pending)
  assert.throws(() => creationReceipt(202, {id: 'abc'}))
  assert.throws(() => creationReceipt(201, {}))
})
