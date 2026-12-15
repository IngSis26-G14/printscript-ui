import {Alert, Box, Button, OutlinedInput, Stack, Typography} from '@mui/material'
import PlayArrow from '@mui/icons-material/PlayArrow'
import {useState} from 'react'
import {useSnippetExecution} from '../hooks/useSnippetExecution.ts'

type Props = {snippetId: string; runDisabled: boolean; hasUnsavedChanges: boolean}

export const SnippetExecution = ({snippetId, runDisabled, hasUnsavedChanges}: Props) => {
  const [input, setInput] = useState('')
  const execution = useSnippetExecution(snippetId)
  const submit = () => {
    if (execution.submitInput(input)) setInput('')
  }

  return (
    <Stack spacing={1} mt={1}>
      <Stack direction="row" spacing={1} alignItems="center">
        <Button variant="contained" startIcon={<PlayArrow/>} disabled={runDisabled || execution.busy}
          onClick={() => {setInput(''); void execution.start()}}>Run saved snippet</Button>
        <Button variant="outlined" color="error" disabled={!execution.busy || execution.phase === 'cancelling'}
          onClick={execution.cancel}>Stop</Button>
        <Typography variant="body2" role="status">{execution.phase.replace('_', ' ')}</Typography>
      </Stack>
      {hasUnsavedChanges && <Typography variant="caption">Save your changes before running.</Typography>}
      <Box component="pre" role="log" aria-label="Execution output" aria-live="polite" sx={{
        m: 0, p: 2, minHeight: 200, maxHeight: 350, overflow: 'auto', bgcolor: 'black',
        color: 'white', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', fontFamily: 'monospace',
      }}>{execution.output.join('\n')}</Box>
      <Stack direction="row" spacing={1}>
        <OutlinedInput fullWidth value={input} disabled={execution.pending === null}
          inputProps={{maxLength: 4096, 'aria-label': 'Program input'}}
          placeholder={execution.pending === null ? 'Waiting for program to request input' : 'Type input and press Enter'}
          onChange={event => setInput(event.target.value)}
          onKeyDown={event => {if (event.key === 'Enter' && !event.nativeEvent.isComposing) {event.preventDefault(); submit()}}}/>
        <Button onClick={submit} disabled={execution.pending === null}>Send</Button>
      </Stack>
      {execution.message && <Alert severity={execution.phase === 'failed' || execution.phase === 'timed_out'
        ? 'error' : execution.phase === 'completed' ? 'success' : 'info'}>{execution.message}</Alert>}
    </Stack>
  )
}
