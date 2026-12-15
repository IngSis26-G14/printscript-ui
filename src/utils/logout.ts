import type {LogoutOptions} from '@auth0/auth0-react'
import type {QueryClient} from 'react-query'

export const sessionEnding = 'session-ending'

export function endSession(
  browser: Pick<Window, 'dispatchEvent'> & {location: {origin: string}},
  cache: QueryClient,
  logout: (options: LogoutOptions) => Promise<void>,
) {
  browser.dispatchEvent(new Event(sessionEnding))
  cache.clear()
  return logout({logoutParams: {returnTo: new URL('/login', browser.location.origin).href}})
}
