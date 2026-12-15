export type Account = 'owner' | 'reader'

export function authOrigin() {
  const domain = Cypress.env('auth0_domain')
  if (!domain) throw new Error('Configure AUTH0_DOMAIN for the dedicated test tenant')
  const url = new URL(domain.includes('://') ? domain : 'https://' + domain)
  if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/') {
    throw new Error('Expected an HTTPS Auth0 host')
  }
  return url.origin
}

export function loginViaAuth0Ui(account: Account) {
  const prefix = account === 'reader' ? 'AUTH0_READER_' : 'AUTH0_'
  if (!Cypress.env(prefix + 'USERNAME') || !Cypress.env(prefix + 'PASSWORD')) {
    throw new Error('Missing dedicated ' + account + ' test credentials')
  }
  // A fresh SDK login for each isolated scenario. Never extract or persist a bearer token.
  const list = account + 'Home'
  cy.intercept({method: 'GET', pathname: '/api/snippets'}).as(list)
  cy.intercept({method: 'GET', pathname: '/api/file-types'}).as(account + 'Types')
  cy.visit('/')
  cy.origin(authOrigin(), {args: {prefix}}, ({prefix}) => {
    const options = {log: false, parseSpecialCharSequences: false}
    cy.get('input#username', {timeout: 30000}).should('be.visible')
      .type(Cypress.env(prefix + 'USERNAME'), options)
    cy.get('input#password').type(Cypress.env(prefix + 'PASSWORD'), options)
    cy.contains('button[value=default]', 'Continue').click({log: false})
  })
  cy.wait('@' + list, {requestTimeout: 30000, log: false}).then(({response}) => {
    expect(response?.statusCode).to.eq(200)
    expect(response?.body.snippets).to.be.an('array')
  })
  cy.wait('@' + account + 'Types', {requestTimeout: 30000, log: false})
    .its('response.statusCode').should('eq', 200)
  cy.location('origin').should('eq', new URL(Cypress.config('baseUrl')!).origin)
  cy.location('pathname').should('eq', '/')
  cy.get('button[aria-label="Logout"]').should('be.visible')
}




