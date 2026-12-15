import {authOrigin} from '../support/auth-provider-commands/auth0'

describe('Protected routes test', () => {
  it('should redirect to login when accessing a protected route unauthenticated', () => {
    cy.visit('/')
    cy.origin(authOrigin(), () => {
      // Universal Login owns the path. Verify the actual sign-in destination.
      cy.location('pathname', {timeout: 30000}).should('include', '/login')
      cy.get('input#username').should('be.visible')
      cy.get('input#password').should('be.visible')
    })
  })

  it('should display login content', () => {
    cy.visit('/login')
    cy.contains('button', 'Log in').should('be.visible').and('be.enabled')
    cy.contains('Password').should('be.visible')
  })

  it('should not redirect to login when the user is already authenticated', () => {
    cy.loginToAuth0()
    // Navigate within the authenticated SPA, retaining the SDK's in-memory session.
    cy.contains('button', 'Rules').click()
    cy.location('pathname').should('eq', '/rules')
    cy.intercept({method: 'GET', pathname: '/api/snippets'}).as('returnHome')
    cy.contains('button', 'Snippets').click()
    cy.wait('@returnHome', {log: false}).its('response.statusCode').should('eq', 200)
    cy.location('pathname').should('eq', '/').and('not.include', '/login')
    cy.get('button[aria-label="Logout"]').should('be.visible')
  })
})
