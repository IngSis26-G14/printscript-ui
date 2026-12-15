import {useAuth0} from '@auth0/auth0-react'
import {Button, Container, Stack, Typography} from '@mui/material'

export function Login() {
  const {loginWithRedirect, isLoading, isAuthenticated, error} = useAuth0()
  return (
    <Container maxWidth="xs">
      <Stack spacing={2} mt={8}>
        <Typography variant="h4" component="h1">Printscript</Typography>
        {error && <Typography role="alert">Sign-in failed. Please try again.</Typography>}
        {isAuthenticated ? <Button href="/">Open snippets</Button> : <>
          <Typography>Log in with Auth0 to access your snippets and rules.</Typography>
          <Typography>Password reset is available on the Auth0 sign-in page.</Typography>
          <Button variant="contained" disabled={isLoading}
            onClick={() => void loginWithRedirect({appState: {returnTo: '/'}})}>Log in</Button>
        </>}
      </Stack>
    </Container>
  )
}
