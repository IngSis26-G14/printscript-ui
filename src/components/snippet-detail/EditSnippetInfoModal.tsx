import {Box, Button, Divider, MenuItem, TextField, Typography} from "@mui/material";
import {PRINTSCRIPT_VERSIONS} from "../../utils/snippet.ts";
import {useEffect, useState} from "react";
import {ModalWrapper} from "../common/ModalWrapper.tsx";

type EditSnippetInfoModalProps = {
  open: boolean
  name: string
  description?: string
  version?: string
  loading: boolean
  onClose: () => void
  onSave: (info: { name: string, description: string, version?: string }) => void
}

export const EditSnippetInfoModal = ({open, name, description, version, loading, onClose, onSave}: EditSnippetInfoModalProps) => {
  const [newVersion, setNewVersion] = useState(version)
  const [newName, setNewName] = useState(name)
  const [newDescription, setNewDescription] = useState(description ?? '')

  // Start from the current values every time the modal opens
  useEffect(() => {
    if (open) {
      setNewName(name)
      setNewDescription(description ?? '')
      setNewVersion(version)
    }
  }, [open, name, description, version])

  const unchanged = newName.trim() === name && newDescription.trim() === (description ?? '') && newVersion === version

  return (
      <ModalWrapper open={open} onClose={onClose}>
        <Typography variant="h5">Edit snippet</Typography>
        <Divider/>
        <TextField label="Name" size="small" required value={newName} inputProps={{maxLength: 255}}
                   error={!newName.trim()} helperText={!newName.trim() ? "The name cannot be empty" : undefined}
                   onChange={(e) => setNewName(e.target.value)}/>
        <TextField label="Description" size="small" multiline minRows={2} value={newDescription}
                   inputProps={{maxLength: 255}} onChange={(e) => setNewDescription(e.target.value)}/>
        {version && <TextField select size="small" label="PrintScript version" value={newVersion ?? version}
                               helperText="Changing versions validates the saved source."
                               onChange={e => setNewVersion(e.target.value)}>
          {PRINTSCRIPT_VERSIONS.map(v => <MenuItem key={v} value={v}>{v}</MenuItem>)}
        </TextField>}
        <Box display="flex" justifyContent="flex-end" gap={1}>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="contained" disableElevation disabled={loading || !newName.trim() || unchanged}
                  onClick={() => onSave({name: newName.trim(), description: newDescription.trim(),
                    version: newVersion === version ? undefined : newVersion})}>
            Save
          </Button>
        </Box>
      </ModalWrapper>
  )
}
