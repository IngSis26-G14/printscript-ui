import './commands'
import {loginViaAuth0Ui} from './auth-provider-commands/auth0'

Cypress.Commands.add('loginToAuth0', (account = 'owner') => {
  loginViaAuth0Ui(account)
})
