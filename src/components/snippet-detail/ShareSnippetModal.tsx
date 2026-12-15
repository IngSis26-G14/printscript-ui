import {Autocomplete, Box, Button, Divider, TextField, Typography} from "@mui/material";
import {ModalWrapper} from "../common/ModalWrapper.tsx";
import {useMutation, useQuery, useQueryClient} from "react-query";
import {useGetUsers, useSnippetsOperations} from "../../utils/queries.tsx";
import {useEffect, useState} from "react";
import {User} from "../../utils/users.ts";

type ShareSnippetModalProps = {
  snippetId: string
  open: boolean
  onClose: () => void
  onShare: (userId: string) => void
  loading: boolean
}
export const ShareSnippetModal = (props: ShareSnippetModalProps) => {
  const {snippetId, open, onClose, onShare, loading} = props
  const service = useSnippetsOperations()
  const cache = useQueryClient()
  const key = ['sharedUsers', snippetId]
  const shared = useQuery(key, () => service.listSharedUsers(snippetId))
  const revoke = useMutation((userId: string) => service.revokeAccess(snippetId, userId), {
    onSuccess: () => cache.invalidateQueries(key)
  })
  const [name, setName] = useState("")
  const [debouncedName, setDebouncedName] = useState("")
  const {data, isLoading} = useGetUsers(debouncedName, 1, 5)
  const [selectedUser, setSelectedUser] = useState<User | undefined>()

  useEffect(() => {
    const getData = setTimeout(() => {
      setDebouncedName(name)
    }, 350)
    return () => clearTimeout(getData)
  }, [name])

  function handleSelectUser(newValue: User | null) {
    setSelectedUser(newValue ?? undefined)
  }

  return (
      <ModalWrapper open={open} onClose={onClose}>
        <Typography variant={"h5"}>Share your snippet</Typography>
        <Divider/>
        <Box mt={2}>
          <Autocomplete
              renderInput={(params) => <TextField {...params} data-testid="share-recipient" label="Type the user's email"/>}
              options={data?.users ?? []}
              isOptionEqualToValue={(option, value) =>
                  option.id === value.id
              }
              getOptionLabel={(option) => option.name}
              loading={isLoading}
              value={selectedUser ?? null}
              onInputChange={(_: unknown, newValue: string | null) => setName(newValue ?? '')}
              onChange={(_: unknown, newValue: User | null) => handleSelectUser(newValue)}
          />
          {shared.data?.map(user => (
            <Box key={user.userId} display="flex" justifyContent="space-between" alignItems="center">
              <Typography>{user.email ?? user.name ?? user.userId} ({user.permission})</Typography>
              <Button color="error" disabled={loading || revoke.isLoading}
                      onClick={() => revoke.mutate(user.userId)}>Revoke access</Button>
            </Box>
          ))}
          {shared.isError && <Typography role="alert">Unable to list shared users.</Typography>}
          {revoke.isError && <Typography role="alert">Could not revoke access.</Typography>}
          <Box mt={4} display={"flex"} width={"100%"} justifyContent={"flex-end"}>
            <Button onClick={onClose} variant={"outlined"}>Cancel</Button>
            <Button data-testid="confirm-share" disabled={!selectedUser || loading || revoke.isLoading} onClick={() => selectedUser && onShare(selectedUser?.id)} sx={{marginLeft: 2}} variant={"contained"}>Share</Button>
          </Box>
        </Box>
      </ModalWrapper>
  )
}
