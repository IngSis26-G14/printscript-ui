import {collection, createManual, row, searchInput, verifyAndRemove} from '../support/snippets'

describe('Home', () => {
  beforeEach(() => { cy.loginToAuth0() })

  it('Renders home', () => {
    cy.contains('header a', 'Printscript').should('be.visible').and('have.text', 'Printscript')
    cy.get(searchInput).should('be.visible')
    cy.get('button[aria-label="search"]').click()
    cy.get('[data-testid="add-snippet"]').should('be.visible').click()
    cy.contains('[role="menuitem"]', 'Create snippet').should('be.visible')
    cy.contains('[role="menuitem"]', 'Load snippet from file').should('be.visible')
  })

  it('Renders the first snippets', () => {
    createManual().then(saved => {
      cy.get('[data-testid="snippet-row"]').should('have.length.greaterThan', 0)
        .and('have.length.lessThan', 10)
      cy.get(row(saved.id)).should('contain.text', saved.name)
      verifyAndRemove(saved)
    })
  })

  it('Can creat snippet find snippets by name', () => {
    createManual().then(saved => {
      cy.intercept({method: 'GET', pathname: collection, query: {name: saved.name}}).as('search')
      cy.get(searchInput).clear().type(saved.name + '{enter}')
      cy.wait('@search', {log: false, requestTimeout: 10000}).then(({response}) => {
        expect(response?.statusCode).to.eq(200)
        expect(response?.body.count).to.eq(1)
        expect(response?.body.snippets[0]).to.include({id: saved.id, name: saved.name})
      })
      cy.get('[data-testid="snippet-row"]').should('have.length', 1).and('contain.text', saved.name)
      verifyAndRemove(saved)
    })
  })
})
