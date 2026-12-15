// All requests originate in the authenticated application. Intercepts only observe traffic.
export const collection = '/api/snippets'
export const searchInput = 'input[aria-label="search"]'
const createEditor = '[data-testid="add-snippet-code-editor"] textarea'
export const editor = '#snippet-source'
export const row = (id: string) => '[data-testid="snippet-row"][data-snippet-id="' + id + '"]'
export const drawer = (id: string) => '[data-testid="snippet-detail"][data-snippet-id="' + id + '"]'
export type Saved = {id: string; name: string; code: string}

function save(name: string, code: string) {
  cy.get(createEditor).should('have.value', code)
  const created = 'create' + name
  const refreshed = 'firstPage' + name
  cy.intercept({method: 'POST', pathname: collection, times: 1}).as(created)
  cy.intercept({method: 'GET', pathname: collection, times: 1}).as(refreshed)
  cy.contains('button', 'Save Snippet').should('be.enabled').click()
  return cy.wait('@' + created, {log: false}).then(({request, response}) => {
    expect(request.body).to.include({name, code, languageName: 'PrintScript', version: '1.1'})
    // These scenarios exercise synchronous creation. A pending registration is not success.
    expect(response?.statusCode, 'active creation').to.eq(201)
    const id: string = response?.body.id
    expect(id).to.match(/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i)
    return {id, name, code}
  }).then(saved => {
    cy.wait('@' + refreshed, {log: false}).then(({response}) => {
      expect(response?.statusCode).to.eq(200)
      expect(response?.body).to.include({page: 0, pageSize: 10})
      expect(response?.body.snippets.map((item: {id: string}) => item.id)).to.include(saved.id)
    })
    return cy.get(row(saved.id)).should('contain.text', name).then(() => saved)
  })
}

export function createManual(code = 'println(1);') {
  const name = 'Acceptance-' + crypto.randomUUID()
  cy.get('[data-testid="add-snippet"]').click()
  cy.contains('[role="menuitem"]', 'Create snippet').click()
  cy.get('#name').type(name)
  cy.get('#demo-simple-select').click()
  cy.get('[data-testid="menu-option-printscript"]').click()
  cy.get(createEditor).type(code, {parseSpecialCharSequences: false})
  return save(name, code)
}

export function createFile() {
  const name = 'Upload-' + crypto.randomUUID()
  return cy.fixture('example_ps.ps', 'utf8').then((code: string) => {
    cy.get('[data-testid="upload-file-input"]').selectFile('cypress/fixtures/example_ps.ps', {force: true})
    cy.get('#name').should('have.value', 'example_ps').clear().type(name)
    cy.get('#demo-simple-select').should('contain.text', 'PrintScript')
    return save(name, code)
  })
}

export function assertDetail(saved: Saved, permission = 'OWNER') {
  cy.intercept({method: 'GET', pathname: collection + '/' + saved.id, times: 1}).as('detail' + saved.id)
  cy.get(row(saved.id)).should('contain.text', saved.name).click()
  cy.wait('@detail' + saved.id, {log: false}).then(({response}) => {
    expect(response?.statusCode).to.eq(200)
    expect(response?.body).to.include({
      id: saved.id, name: saved.name, content: saved.code, language: 'PrintScript', permission,
    })
  })
  cy.get(drawer(saved.id)).should('be.visible').and('contain.text', saved.name)
  cy.get(editor).should('have.value', saved.code)
}

export function deleteOwned(saved: Saved) {
  // Only act on the exact ID and name created by this scenario.
  cy.intercept({method: 'DELETE', pathname: collection + '/' + saved.id, times: 1}).as('remove' + saved.id)
  cy.intercept({method: 'GET', pathname: collection, times: 1}).as('remaining' + saved.id)
  cy.get(drawer(saved.id)).should('contain.text', saved.name)
    .find('button[aria-label="Delete"]').click()
  cy.contains('Are you sure you want to delete this snippet?').should('be.visible')
  cy.get('[data-testid="confirm-delete"]').click()
  cy.wait('@remove' + saved.id, {log: false}).its('response.statusCode').should('eq', 204)
  cy.wait('@remaining' + saved.id, {log: false}).then(({response}) => {
    expect(response?.statusCode).to.eq(200)
    expect(response?.body.snippets.map((item: {id: string}) => item.id)).not.to.include(saved.id)
  })
  cy.get(drawer(saved.id)).should('not.exist')
  cy.get(row(saved.id)).should('not.exist')
}

export function verifyAndRemove(saved: Saved) {
  assertDetail(saved)
  deleteOwned(saved)
}
