import {test} from 'node:test'
import assert from 'node:assert/strict'
import {creationReceipt} from '../src/utils/snippet.ts'

test('created snippets need only an ID', () => {
  assert.deepEqual(creationReceipt(201, {id: 'abc'}), {id: 'abc'})
})

test('pending registration stays distinguishable from active ownership', () => {
  const pending = {id: 'abc', status: 'PENDING_REGISTRATION'}
  assert.deepEqual(creationReceipt(202, pending), pending)
  assert.throws(() => creationReceipt(202, {id: 'abc'}))
  assert.throws(() => creationReceipt(201, {}))
})
