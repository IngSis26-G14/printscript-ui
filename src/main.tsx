import React from 'react';
import {Login} from './screens/Login.tsx'
import App from './App.tsx'
import './index.css'
import {createRoot} from "react-dom/client";
import {PaginationProvider} from "./contexts/paginationProvider.tsx";
import {SnackbarProvider} from "./contexts/snackbarProvider.tsx";
import {Auth0Provider} from "@auth0/auth0-react";

// A restored page must recheck the provider before showing the previous session.
window.addEventListener('pageshow', event => {
  if (event.persisted) window.location.reload()
})

const root = createRoot(document.getElementById('root')!)

async function start() {
  // Swarm mounts public Auth0 client settings here. Local builds ship an empty object.
  const response = await fetch('/auth-settings.json', {cache: 'no-store'})
  if (!response.ok) throw new Error('Settings unavailable')
  const {
    domain = import.meta.env.VITE_AUTH0_DOMAIN,
    clientId = import.meta.env.VITE_AUTH0_CLIENT_ID,
    audience = import.meta.env.VITE_AUTH0_AUDIENCE,
  } = await response.json()
  if (!domain || !clientId || !audience) throw new Error('Incomplete Auth0 settings')
  root.render(
    <React.StrictMode>
        <Auth0Provider
            domain={domain}
            clientId={clientId}
            authorizationParams={{
                redirect_uri: window.location.origin,
                // Without the API audience Auth0 issues a token the backend rejects (401)
                audience,
            }}
        >
            <PaginationProvider>
                <SnackbarProvider>
                    {window.location.pathname === '/login' ? <Login/> : <App/>}
                </SnackbarProvider>
            </PaginationProvider>
        </Auth0Provider>
    </React.StrictMode>,
  )
}

void start().catch(() => root.render(<p role="alert">Unable to load sign-in settings.</p>))
