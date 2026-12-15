import {assertDetail, collection, createManual, deleteOwned, editor, verifyAndRemove} from '../support/snippets'

function setLineBreakRule(enabled: boolean) {
  const path = '/api/config/format/rules'
  const rule = 'mandatory-line-break-after-statement'
  const checkbox = '[data-testid="formatting-rules"] input[aria-label="' + rule + '"]'
  const tag = enabled ? 'enable' : 'restore'
  cy.intercept({method: 'GET', pathname: path}).as(tag + 'Rules')
  cy.contains('button', 'Rules').click()
  cy.wait('@' + tag + 'Rules', {log: false}).its('response.statusCode').should('eq', 200)
  return cy.get(checkbox).then(input => {
    const previous = input.is(':checked')
    if (previous !== enabled) {
      cy.intercept({method: 'PUT', pathname: path}).as(tag + 'Save')
      cy.get(checkbox).parent().click()
      cy.get(checkbox).should(enabled ? 'be.checked' : 'not.be.checked')
      cy.contains('[data-testid="formatting-rules"] button', 'Save').click()
      cy.wait('@' + tag + 'Save', {log: false}).its('response.statusCode').should('eq', 200)
      cy.wait('@' + tag + 'Rules', {log: false}).then(({response}) => {
        const rules: {name: string, isActive: boolean}[] = response?.body
        expect(rules.find(item => item.name === rule)?.isActive).to.eq(enabled)
      })
    }
    cy.contains('button', 'Snippets').click()
    return cy.get('[data-testid="add-snippet"]').should('be.visible').then(() => previous)
  })
}

describe('Snippet detail', () => {
  it('Can share a snippet ', () => {
    // A first list request alone does not create an AuthService user.
    cy.loginToAuth0('reader')
    createManual().then(verifyAndRemove)
    cy.get('button[aria-label="Logout"]').click()
    cy.location('pathname', {timeout: 30000}).should('eq', '/login')
    cy.contains('button', 'Log in').should('be.enabled')

    cy.loginToAuth0('owner')
    createManual().then(saved => {
      assertDetail(saved)
      const path = collection + '/' + saved.id
      const email = Cypress.env('AUTH0_READER_USERNAME').toLowerCase()
      cy.intercept({method: 'GET', pathname: path + '/users'}).as('grants')
      cy.intercept({method: 'POST', pathname: path + '/share'}).as('grant')
      cy.get('button[aria-label="Share"]').click()
      cy.wait('@grants', {log: false}).its('response.statusCode').should('eq', 200)
      cy.get('[data-testid="share-recipient"] input').type(email, {log: false, parseSpecialCharSequences: false})
      cy.get('[role="option"]', {timeout: 10000, log: false}).filter((_, option) => {
        const label = option.textContent?.trim().toLowerCase() ?? ''
        return label === email || label.endsWith('(' + email + ')')
      }).should('have.length', 1).click({log: false})
      cy.get('[data-testid="confirm-share"]').should('be.enabled').click()
      cy.wait('@grant', {log: false}).then(({request, response}) => {
        expect(request.body.targetUserEmail.toLowerCase() === email, 'dedicated recipient').to.eq(true)
        expect(response?.statusCode).to.eq(204)
      })
      cy.wait('@grants', {log: false}).then(({response}) => {
        expect(response?.statusCode).to.eq(200)
        const grants: {email: string, permission: string}[] = response?.body
        expect(grants.some(g => g.email?.toLowerCase() === email && g.permission === 'READ'),
          'persisted Reader grant').to.eq(true)
      })
      cy.contains('button', 'Revoke access').should('be.visible')
      cy.contains('button', 'Cancel').click()
      deleteOwned(saved)
    })
  })

  it('Can run snippets', () => {
    cy.loginToAuth0()
    createManual().then(saved => {
      assertDetail(saved)
      cy.contains('button', 'Run saved snippet').should('be.enabled').click()
      cy.get('[role="log"][aria-label="Execution output"]', {timeout: 30000})
        .should('be.visible').and('have.text', '1')
      cy.get('[role="status"]').should('have.text', 'completed')
      deleteOwned(saved)
    })
  })

  it('Can format snippets', () => {
    cy.loginToAuth0()
    setLineBreakRule(true).as('previousRule', {type: 'static'})
    createManual('println(1);println(2);').then(saved => {
      assertDetail(saved)
      cy.intercept({method: 'POST', pathname: '/api/format'}).as('format')
      cy.get('button[aria-label="Format"]').click()
      cy.wait('@format', {log: false}).then(({request, response}) => {
        expect(request.body.content).to.eq(saved.code)
        expect(response?.statusCode).to.eq(200)
        expect(response?.body.success).to.eq(true)
        const formatted = response?.body.formattedCode
        expect(formatted).to.be.a('string').and.not.eq(saved.code)
        expect(formatted).to.match(/^println\(1\);[ \t]*\r?\n\s*println\(2\);\s*$/)
        cy.get(editor).should('have.value', formatted.replace(/\r\n/g, '\n'))
      })
      deleteOwned(saved)
    })
    cy.get<boolean>('@previousRule').then(previous => {
      if (!previous) setLineBreakRule(false)
    })
  })

  it('Can save snippets', () => {
    cy.loginToAuth0()
    createManual().then(saved => {
      assertDetail(saved)
      const path = collection + '/' + saved.id
      const updated = saved.code + '\nprintln(2);'
      cy.intercept({method: 'PUT', pathname: path}).as('update')
      cy.intercept({method: 'GET', pathname: path}).as('readBack')
      cy.get(editor).type('{moveToEnd}{enter}println(2);')
      cy.get(editor).should('have.value', updated)
      cy.get('button[aria-label="Save changes"]').should('be.enabled').click()
      cy.wait('@update', {log: false}).then(({request, response}) => {
        expect(request.body.content).to.eq(updated)
        expect(response?.statusCode).to.eq(204)
      })
      cy.wait('@readBack', {log: false}).then(({response}) => {
        expect(response?.statusCode).to.eq(200)
        expect(response?.body).to.include({id: saved.id, content: updated})
      })
      cy.get('button[aria-label="Save changes"]').should('be.disabled')
      cy.get(editor).should('have.value', updated)
      deleteOwned(saved)
    })
  })

  it('Can delete snippets', () => {
    cy.loginToAuth0()
    createManual().then(saved => {
      assertDetail(saved)
      deleteOwned(saved)
    })
  })
})
