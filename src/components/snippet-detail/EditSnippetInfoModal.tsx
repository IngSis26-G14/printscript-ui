import {Box, Button, Divider, TextField, Typography} from "@mui/material";
import {useEffect, useState} from "react";
import {ModalWrapper} from "../common/ModalWrapper.tsx";

type EditSnippetInfoModalProps = {
  open: boolean
  name: string
  description?: string
  loading: boolean
  onClose: () => void
  onSave: (info: { name: string, description: string }) => void
}

/** Edits the snippet's name and description (the code is edited in the editor). */
export const EditSnippetInfoModal = ({open, name, description, loading, onClose, onSave}: EditSnippetInfoModalProps) => {
  const [newName, setNewName] = useState(name)
  const [newDescription, setNewDescription] = useState(description ?? '')

  // Start from the current values every time the modal opens
  useEffect(() => {
    if (open) {
      setNewName(name)
      setNewDescription(description ?? '')
    }
  }, [open, name, description])

  const unchanged = newName.trim() === name && newDescription.trim() === (description ?? '')

  return (
      <ModalWrapper open={open} onClose={onClose}>
        <Typography variant="h5">Edit snippet</Typography>
        <Divider/>
        <TextField label="Name" size="small" required value={newName} inputProps={{maxLength: 255}}
                   error={!newName.trim()} helperText={!newName.trim() ? "The name cannot be empty" : undefined}
                   onChange={(e) => setNewName(e.target.value)}/>
        <TextField label="Description" size="small" multiline minRows={2} value={newDescription}
                   inputProps={{maxLength: 255}} onChange={(e) => setNewDescription(e.target.value)}/>
        <Box display="flex" justifyContent="flex-end" gap={1}>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="contained" disableElevation disabled={loading || !newName.trim() || unchanged}
                  onClick={() => onSave({name: newName.trim(), description: newDescription.trim()})}>
            Save
          </Button>
        </Box>
      </ModalWrapper>
  )
}
