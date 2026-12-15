import {useEffect, useRef, useState} from "react";
import Editor from "react-simple-code-editor";
import {highlight, languages} from "prismjs";
import "prismjs/components/prism-clike";
import "prismjs/components/prism-javascript";
import "prismjs/themes/prism-okaidia.css";
import {Alert, Box, CircularProgress, IconButton, Menu, MenuItem, Tooltip, Typography} from "@mui/material";
import CloseIcon from '@mui/icons-material/Close';
import {
  useSavedLint, useUpdateSnippetById
} from "../utils/queries.tsx";
import {useFormatSnippet, useGetFormattedSnippet, useGetSnippetById, useShareSnippet} from "../utils/queries.tsx";
import {Bòx} from "../components/snippet-table/SnippetBox.tsx";
import {BugReport, Delete, Download, Edit, Save, Share, UploadFile} from "@mui/icons-material";
import {EditSnippetInfoModal} from "../components/snippet-detail/EditSnippetInfoModal.tsx";
import {ShareSnippetModal} from "../components/snippet-detail/ShareSnippetModal.tsx";
import {TestSnippetModal} from "../components/snippet-test/TestSnippetModal.tsx";
import {canEditSnippet, isSnippetOwner, Snippet} from "../utils/snippet.ts";
import {SnippetExecution} from "./SnippetExecution.tsx";
import ReadMoreIcon from '@mui/icons-material/ReadMore';
import {queryClient} from "../App.tsx";
import {DeleteConfirmationModal} from "../components/snippet-detail/DeleteConfirmationModal.tsx";
import {useSnackbarContext} from "../contexts/snackbarContext.tsx";

type SnippetDetailProps = {
  id: string;
  handleCloseModal: () => void;
}

const saveFile = (fileName: string, content: string) => {
  const url = URL.createObjectURL(new Blob([content], {type: 'text/plain'}))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}

/** Downloads the saved code or its formatted version (with the owner's format rules). */
const DownloadButton = ({snippet, onError}: { snippet?: Snippet, onError: (error: Error) => void }) => {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const {mutate: getFormatted, isLoading} = useGetFormattedSnippet()
  if (!snippet) return null;

  const downloadOriginal = () => {
    setAnchor(null)
    saveFile(`${snippet.name}.${snippet.extension}`, snippet.content)
  }
  const downloadFormatted = () => {
    setAnchor(null)
    getFormatted(snippet.id, {
      onSuccess: (formatted) => saveFile(`${snippet.name}.formatted.${snippet.extension}`, formatted),
      onError,
    })
  }

  return (
    <>
      <Tooltip title={"Download"}>
        <IconButton onClick={(e) => setAnchor(e.currentTarget)} disabled={isLoading}>
          {isLoading ? <CircularProgress size={24}/> : <Download/>}
        </IconButton>
      </Tooltip>
      <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)}>
        <MenuItem onClick={downloadOriginal}>Original</MenuItem>
        <MenuItem onClick={downloadFormatted}>Formatted</MenuItem>
      </Menu>
    </>
  )
}

export const SnippetDetail = (props: SnippetDetailProps) => {
  const {id, handleCloseModal} = props;
  const [code, setCode] = useState(
      ""
  );
  const [shareModalOppened, setShareModalOppened] = useState(false)
  const [deleteConfirmationModalOpen, setDeleteConfirmationModalOpen] = useState(false)
  const [testModalOpened, setTestModalOpened] = useState(false);
  const [editInfoModalOpened, setEditInfoModalOpened] = useState(false);

  const {data: snippet, isLoading} = useGetSnippetById(id);
  const lint = useSavedLint(id, !!snippet?.permission)
  const {mutate: shareSnippet, isLoading: loadingShare} = useShareSnippet()
  const {createSnackbar} = useSnackbarContext()
  const showError = (error: Error) => createSnackbar('error', error.message)
  const {mutate: formatSnippet, isLoading: isFormatLoading, data: formatSnippetData} = useFormatSnippet()
  const {mutate: updateSnippet, isLoading: isUpdateSnippetLoading} = useUpdateSnippetById({onSuccess: () => {
    queryClient.invalidateQueries(['snippet', id])
    queryClient.invalidateQueries(['savedLint', id])
    queryClient.invalidateQueries(['listSnippets'])
  }})

  const handleSaveInfo = (info: { name: string, description: string, version?: string }) => {
    updateSnippet({id, updateSnippet: info}, {
      onSuccess: () => {
        setEditInfoModalOpened(false)
        createSnackbar('success', 'Snippet updated')
      },
      onError: showError,
    })
  }

  // The backend validates every request; these only hide what the user cannot do
  const canEdit = canEditSnippet(snippet)
  const isOwner = isSnippetOwner(snippet)

  // A background refetch must not replace an unsaved draft.
  const savedContent = snippet?.content
  const lastSaved = useRef<{id: string, content: string}>()
  useEffect(() => {
    if (savedContent === undefined) return
    const previous = lastSaved.current
    lastSaved.current = {id, content: savedContent}
    setCode(current => previous?.id === id && current !== previous.content ? current : savedContent)
  }, [id, savedContent])

  useEffect(() => {
    if (formatSnippetData) {
      setCode(formatSnippetData)
    }
  }, [formatSnippetData])


  async function handleShareSnippet(userId: string) {
    shareSnippet({snippetId: id, userId}, {
      onSuccess: () => {
        void queryClient.invalidateQueries(['sharedUsers', id])
        createSnackbar('success', 'Snippet shared')
      },
      onError: showError,
    })
  }

  return (
      <Box p={4} minWidth={'60vw'} data-testid="snippet-detail" data-snippet-id={snippet?.id}>
        <Box width={'100%'} p={2} display={'flex'} justifyContent={'flex-end'}>
          <IconButton aria-label="Close snippet" onClick={handleCloseModal}><CloseIcon/></IconButton>
        </Box>
        {
          isLoading ? (<>
            <Typography fontWeight={"bold"} mb={2} variant="h4">Loading...</Typography>
            <CircularProgress/>
          </>) : <>
            <Box display="flex" alignItems="center" gap={1}>
              <Typography variant="h4" fontWeight={"bold"}>{snippet?.name ?? "Snippet"}</Typography>
              {canEdit && (
                <Tooltip title={"Edit snippet details"}>
                  <IconButton onClick={() => setEditInfoModalOpened(true)}>
                    <Edit/>
                  </IconButton>
                </Tooltip>
              )}
            </Box>
            {snippet?.description && <Typography>{snippet.description}</Typography>}
            <Typography variant="body2" color="text.secondary">
              PrintScript {snippet?.version ?? "?"}{snippet?.permission && snippet.permission !== 'OWNER' ? ` · shared with you (${snippet.permission === 'READ' ? 'read only' : 'can edit'})` : ''}
            </Typography>
            {snippet?.permission && (lint.isError
              ? <Alert severity="warning">Saved lint results are unavailable.</Alert>
              : lint.data && <Box>
                <Typography variant="body2">Saved source lint: {lint.data.status}</Typography>
                {lint.data.diagnostics.length > 0 && <Alert severity="warning">
                  <ul>{lint.data.diagnostics.map((message, index) => <li key={index}>{message}</li>)}</ul>
                </Alert>}
              </Box>)}
            {snippet?.lastEngineValidation && (
              <Alert severity={snippet.lastEngineValidation.valid ? 'success' : 'warning'}>
                Last saved-source validation with engine {snippet.lastEngineValidation.engineVersion}:{' '}
                {snippet.lastEngineValidation.valid ? 'valid' : 'invalid'}
              </Alert>
            )}
            <Box display="flex" flexDirection="row" gap="8px" padding="8px">
              {isOwner && (
                <Tooltip title={"Share"}>
                  <IconButton onClick={() => setShareModalOppened(true)}>
                    <Share/>
                  </IconButton>
                </Tooltip>
              )}
              <Tooltip title={"Test"}>
                <IconButton onClick={() => setTestModalOpened(true)}>
                  <BugReport/>
                </IconButton>
              </Tooltip>
              <DownloadButton snippet={snippet} onError={showError}/>
              {canEdit && (<>
                <Tooltip title="Load file into editor">
                  <IconButton component="label" disabled={isUpdateSnippetLoading || isFormatLoading}>
                    <UploadFile/>
                    <input hidden type="file" accept={`.${snippet?.extension}`} onChange={async event => {
                      const file = event.target.files?.[0]
                      event.target.value = ''
                      if (!file || !snippet) return
                      if (!file.name.toLowerCase().endsWith(`.${snippet.extension.toLowerCase()}`)) {
                        createSnackbar('error', `Please select a .${snippet.extension} file`)
                        return
                      }
                      try {
                        const source = await file.text()
                        if (!source.trim() || source.length > 1000) {
                          createSnackbar('error', 'Select a nonempty file of up to 1000 characters')
                          return
                        }
                        setCode(source)
                      } catch {
                        createSnackbar('error', 'Unable to read the selected file')
                      }
                    }}/>
                  </IconButton>
                </Tooltip>
                <Tooltip title={"Format"}>
                  <IconButton onClick={() => formatSnippet({content: code, version: snippet?.version}, {onError: showError})} disabled={isFormatLoading}>
                    <ReadMoreIcon />
                  </IconButton>
                </Tooltip>
                <Tooltip title={"Save changes"}>
                  <IconButton color={"primary"} onClick={() => updateSnippet({id: id, updateSnippet: {content: code}}, {onError: showError})} disabled={isUpdateSnippetLoading || snippet?.content === code} >
                    <Save />
                  </IconButton>
                </Tooltip>
              </>)}
              {isOwner && (
                <Tooltip title={"Delete"}>
                  <IconButton onClick={() => setDeleteConfirmationModalOpen(true)} >
                    <Delete color={"error"} />
                  </IconButton>
                </Tooltip>
              )}
            </Box>
            <Box display={"flex"} gap={2}>
              <Bòx flex={1} height={"fit-content"} overflow={"none"} minHeight={"500px"} bgcolor={'black'} color={'white'} code={code}>
                <Editor
                    textareaId="snippet-source"
                    value={code}
                    padding={10}
                    onValueChange={(code) => setCode(code)}
                    readOnly={!canEdit}
                    highlight={(code) => highlight(code, languages.js, "javascript")}
                    maxLength={1000}
                    style={{
                      minHeight: "500px",
                      fontFamily: "monospace",
                      fontSize: 17,
                    }}
                />
              </Bòx>
            </Box>
            <Box pt={1} flex={1} marginTop={2}>
              <Alert severity="info">Output</Alert>
              {snippet && <SnippetExecution key={snippet.id} snippetId={snippet.id}
                runDisabled={code !== snippet.content || isUpdateSnippetLoading}
                hasUnsavedChanges={code !== snippet.content}/>}
            </Box>
          </>
        }
        {isOwner && shareModalOppened && <ShareSnippetModal snippetId={id} loading={loadingShare || isLoading} open={shareModalOppened}
                           onClose={() => setShareModalOppened(false)}
                           onShare={handleShareSnippet}/>}
        <EditSnippetInfoModal open={editInfoModalOpened} name={snippet?.name ?? ''} description={snippet?.description}
                              version={snippet?.version}
                              loading={isUpdateSnippetLoading} onClose={() => setEditInfoModalOpened(false)}
                              onSave={handleSaveInfo}/>
        {testModalOpened && <TestSnippetModal key={id} snippetId={id} open={true} onClose={() => setTestModalOpened(false)} readOnly={!canEdit}/>}
        <DeleteConfirmationModal open={deleteConfirmationModalOpen} onClose={() => setDeleteConfirmationModalOpen(false)} id={snippet?.id ?? ""} setCloseDetails={handleCloseModal} />
      </Box>
  );
}

