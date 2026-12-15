import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Auth0Client} from '@auth0/auth0-spa-js'
import {QueryClient} from 'react-query'
import {endSession, sessionEnding} from '../src/utils/logout.ts'

for (const location of ['http://localhost:3000/', 'https://dev.example.org/rules']) {
  test(`logout clears queries and signals execution teardown before SDK redirect from ${location}`, async () => {
    const browser = Object.assign(new EventTarget(), {location: new URL(location)})
    const cache = new QueryClient()
    cache.setQueryData(['listSnippets'], ['private'])
    cache.setQueryData('formatRules', ['private'])
    let notified = false
    browser.addEventListener(sessionEnding, () => {notified = true})

    // The SDK removes its cookies via document.cookie even for an empty session.
    globalThis.document = {cookie: ''}
    try {
      const auth = new Auth0Client({domain: 'login.example.org', clientId: 'public-client'})
      let destination
      await endSession(browser, cache, options => auth.logout({
        ...options,
        openUrl: url => {
          assert.ok(notified)
          assert.equal(cache.getQueryCache().getAll().length, 0)
          destination = new URL(url)
        },
      }))
      assert.equal(destination.origin, 'https://login.example.org')
      assert.equal(destination.pathname, '/v2/logout')
      assert.equal(destination.searchParams.get('client_id'), 'public-client')
      assert.equal(destination.searchParams.get('returnTo'), browser.location.origin + '/login')
    } finally {
      delete globalThis.document
      cache.clear()
    }
  })
}
