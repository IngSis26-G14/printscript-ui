import {useEffect, useRef, useState} from "react";
import Editor from "react-simple-code-editor";
import {highlight, languages} from "prismjs";
import "prismjs/components/prism-clike";
import "prismjs/components/prism-javascript";
import "prismjs/themes/prism-okaidia.css";
import {Alert, Box, CircularProgress, IconButton, Menu, MenuItem, Tooltip, Typography} from "@mui/material";
import CloseIcon from '@mui/icons-material/Close';
import {
  useUpdateSnippetById
} from "../utils/queries.tsx";
import {useDownloadSnippet, useFormatSnippet, useGetSnippetById, useShareSnippet} from "../utils/queries.tsx";
import {Bòx} from "../components/snippet-table/SnippetBox.tsx";
import {BugReport, Delete, Download, Edit, Save, Share} from "@mui/icons-material";
import {EditSnippetInfoModal} from "../components/snippet-detail/EditSnippetInfoModal.tsx";
import {ShareSnippetModal} from "../components/snippet-detail/ShareSnippetModal.tsx";
import {TestSnippetModal} from "../components/snippet-test/TestSnippetModal.tsx";
import {canEditSnippet, DownloadVariant, isSnippetOwner, Snippet} from "../utils/snippet.ts";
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

/**
 * Downloads the code saved in the backend (not the editor, which may have unsaved changes) or its
 * formatted version with the owner's rules. Only the owner may format it when it was never formatted.
 */
const DownloadButton = ({snippet, onError}: { snippet?: Snippet, onError: (error: Error) => void }) => {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const {mutate: download, isLoading} = useDownloadSnippet()
  if (!snippet) return null;

  const downloadVariant = (variant: DownloadVariant) => {
    setAnchor(null)
    const suffix = variant === 'formatted' ? '.formatted' : ''
    download({snippetId: snippet.id, variant, formatIfMissing: snippet.permission === 'OWNER'}, {
      onSuccess: (content) => saveFile(`${snippet.name}${suffix}.${snippet.extension}`, content),
      onError,
    })
  }
  const downloadOriginal = () => downloadVariant('original')
  const downloadFormatted = () => downloadVariant('formatted')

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
  const {mutate: shareSnippet, isLoading: loadingShare} = useShareSnippet()
  const {createSnackbar} = useSnackbarContext()
  const showError = (error: Error) => createSnackbar('error', error.message)
  const {mutate: formatSnippet, isLoading: isFormatLoading, data: formatSnippetData} = useFormatSnippet()
  const {mutate: updateSnippet, isLoading: isUpdateSnippetLoading} = useUpdateSnippetById({onSuccess: () => {
    queryClient.invalidateQueries(['snippet', id])
    queryClient.invalidateQueries(['listSnippets'])
  }})

  const handleSaveInfo = ({name, description}: { name: string, description: string }) => {
    updateSnippet({id, updateSnippet: {name, description}}, {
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

  // Load the saved code into the editor, without discarding unsaved edits: the snippet is refetched
  // after every update (e.g. saving its name or description), and its code only replaces the
  // editor's when the editor still had the previous saved version (nothing unsaved).
  const savedContent = snippet?.content
  const lastSavedContent = useRef<string>()
  useEffect(() => {
    if (savedContent === undefined) return
    const previous = lastSavedContent.current
    lastSavedContent.current = savedContent
    setCode((current) => previous === undefined || current === previous ? savedContent : current)
  }, [savedContent]);

  useEffect(() => {
    if (formatSnippetData) {
      setCode(formatSnippetData)
    }
  }, [formatSnippetData])


  async function handleShareSnippet(userId: string) {
    shareSnippet({snippetId: id, userId}, {
      onSuccess: () => createSnackbar('success', 'Snippet shared'),
      onError: showError,
    })
  }

  return (
      <Box p={4} minWidth={'60vw'}>
        <Box width={'100%'} p={2} display={'flex'} justifyContent={'flex-end'}>
          <CloseIcon style={{cursor: "pointer"}} onClick={handleCloseModal}/>
        </Box>
        {
          isLoading ? (<>
            <Typography fontWeight={"bold"} mb={2} variant="h4">Loading...</Typography>
            <CircularProgress/>
          </>) : <>
            <Box display="flex" alignItems="center" gap={1}>
              <Typography variant="h4" fontWeight={"bold"}>{snippet?.name ?? "Snippet"}</Typography>
              {canEdit && (
                <Tooltip title={"Edit name and description"}>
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
              {/*<Tooltip title={runSnippet ? "Stop run" : "Run"}>*/}
              {/*  <IconButton onClick={() => setRunSnippet(!runSnippet)}>*/}
              {/*    {runSnippet ? <StopRounded/> : <PlayArrow/>}*/}
              {/*  </IconButton>*/}
              {/*</Tooltip>*/}
              {/* TODO: we can implement a live mode*/}
              {canEdit && (<>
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
              <SnippetExecution />
            </Box>
          </>
        }
        <ShareSnippetModal loading={loadingShare || isLoading} open={shareModalOppened}
                           onClose={() => setShareModalOppened(false)}
                           onShare={handleShareSnippet}/>
        <EditSnippetInfoModal open={editInfoModalOpened} name={snippet?.name ?? ''} description={snippet?.description}
                              loading={isUpdateSnippetLoading} onClose={() => setEditInfoModalOpened(false)}
                              onSave={handleSaveInfo}/>
        <TestSnippetModal snippetId={id} open={testModalOpened} onClose={() => setTestModalOpened(false)} readOnly={!canEdit}/>
        <DeleteConfirmationModal open={deleteConfirmationModalOpen} onClose={() => setDeleteConfirmationModalOpen(false)} id={snippet?.id ?? ""} setCloseDetails={handleCloseModal} />
      </Box>
  );
}

