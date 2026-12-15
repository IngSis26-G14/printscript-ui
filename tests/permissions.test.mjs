import {test} from 'node:test'
import assert from 'node:assert/strict'
import {canEditSnippet, isSnippetOwner} from '../src/utils/snippet.ts'

for (const [permission, edit, manage] of [
  ['OWNER', true, true], ['WRITE', true, false], ['READ', false, false],
  [undefined, false, false], ['unknown', false, false],
]) {
  test(`detail actions for ${permission}`, () => {
    assert.equal(canEditSnippet({permission}), edit)
    assert.equal(isSnippetOwner({permission}), manage)
  })
}
