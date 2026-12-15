import {createFile, createManual, verifyAndRemove} from '../support/snippets'

describe('Add snippet tests', () => {
  beforeEach(() => { cy.loginToAuth0() })

  it('Can add snippets manually', () => {
    createManual('const snippet: string = "some snippet";\nprintln(snippet);').then(verifyAndRemove)
  })

  it('Can add snippets via file', () => {
    createFile().then(verifyAndRemove)
  })
})
