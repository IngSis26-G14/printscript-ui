declare namespace Cypress {
  interface Chainable {
    /** Sign in through Universal Login and verify an authenticated list response. */
    loginToAuth0(account?: 'owner' | 'reader'): Chainable<void>
  }
}
