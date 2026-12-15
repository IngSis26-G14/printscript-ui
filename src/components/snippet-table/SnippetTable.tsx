import {
  Box,
  Button,
  IconButton,
  InputBase,
  Menu,
  MenuItem,
  Select,
  styled,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TablePagination,
  TableRow
} from "@mui/material";
import {AddSnippetModal} from "./AddSnippetModal.tsx";
import {useRef, useState} from "react";
import {Add, Search} from "@mui/icons-material";
import {LoadingSnippetRow, SnippetRow} from "./SnippetRow.tsx";
import {CreateSnippetWithLang, getFileLanguage, Snippet, SnippetFilters} from "../../utils/snippet.ts";
import {usePaginationContext} from "../../contexts/paginationContext.tsx";
import {useSnackbarContext} from "../../contexts/snackbarContext.tsx";
import {useGetFileTypes} from "../../utils/queries.tsx";

type SnippetTableProps = {
  handleClickSnippet: (id: string) => void;
  snippets?: Snippet[];
  loading: boolean;
  handleSearchSnippet: (snippetName: string) => void;
  onSubmitSearch: () => void;
  filters: Omit<SnippetFilters, 'name'>;
  onChangeFilters: (filters: Omit<SnippetFilters, 'name'>) => void;
}

export const SnippetTable = (props: SnippetTableProps) => {
  const {snippets, handleClickSnippet, loading, handleSearchSnippet, filters, onChangeFilters} = props;
  const [addModalOpened, setAddModalOpened] = useState(false);
  const [popoverMenuOpened, setPopoverMenuOpened] = useState(false)
  const [snippet, setSnippet] = useState<CreateSnippetWithLang | undefined>()

  const popoverRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const {page, page_size: pageSize, count, handleChangePageSize, handleGoToPage} = usePaginationContext()
  const {createSnackbar} = useSnackbarContext()
  const {data: fileTypes} = useGetFileTypes();

  const handleLoadSnippet = async (target: EventTarget & HTMLInputElement) => {
    const files = target.files
    if (!files || !files.length) {
      createSnackbar('error',"Please select at leat one file")
      return
    }
    const file = files[0]
    target.value = ""
    const splitName = file.name.split(".")
    const fileType = getFileLanguage(fileTypes ?? [], splitName.at(-1))
    if (!fileType) {
      createSnackbar('error', `File type ${splitName.at(-1)} not supported`)
      return
    }
    file.text().then((text) => {
      setSnippet({
        name: splitName.slice(0, -1).join("."),
        content: text,
        language: fileType.language,
        extension: fileType.extension
      })
      setAddModalOpened(true)
    }).catch(() => {
      createSnackbar('error', 'Unable to read the selected file')
    })
  }

  function handleClickMenu() {
    setPopoverMenuOpened(false)
  }

  return (
      <>
        <Box display="flex" flexDirection="row" justifyContent="space-between">
          <Box component="form" role="search" onSubmit={event => {
            event.preventDefault()
            props.onSubmitSearch()
          }} sx={{background: 'white', width: '30%', display: 'flex'}}>
            <InputBase
                sx={{ml: 1, flex: 1}}
                placeholder="Search by name"
                inputProps={{'aria-label': 'search'}}
                onChange={e => handleSearchSnippet(e.target.value)}
            />
            <IconButton type="submit" sx={{p: '10px'}} aria-label="search">
              <Search/>
            </IconButton>
          </Box>
          <Box display="flex" gap={1} alignItems="center">
            <Select size="small" value={filters.language ?? ''} displayEmpty inputProps={{'aria-label': 'language'}}
                    onChange={e => onChangeFilters({...filters, language: e.target.value})}>
              <MenuItem value="">All languages</MenuItem>
              {fileTypes?.map(({language}) => <MenuItem key={language} value={language}>{language}</MenuItem>)}
            </Select>
            <Select size="small" value={filters.scope ?? 'all'} sx={{background: 'white'}} inputProps={{'aria-label': 'owner'}}
                    onChange={(e) => onChangeFilters({...filters, scope: e.target.value as SnippetFilters['scope']})}>
              <MenuItem value="all">All snippets</MenuItem>
              <MenuItem value="owned">Created by me</MenuItem>
              <MenuItem value="shared">Shared with me</MenuItem>
            </Select>
            <Select size="small" value={filters.compliance ?? 'all'} sx={{background: 'white'}} inputProps={{'aria-label': 'conformance'}}
                    onChange={(e) => onChangeFilters({...filters, compliance: e.target.value as SnippetFilters['compliance']})}>
              <MenuItem value="all">Any conformance</MenuItem>
              <MenuItem value="valid">Compliant</MenuItem>
              <MenuItem value="invalid">Not compliant</MenuItem>
              <MenuItem value="pending">Pending</MenuItem>
            </Select>
            <Select size="small" value={filters.sort ?? 'newest'} sx={{background: 'white'}} inputProps={{'aria-label': 'sort'}}
                    onChange={(e) => onChangeFilters({...filters, sort: e.target.value as SnippetFilters['sort']})}>
              <MenuItem value="newest">Newest first</MenuItem>
              <MenuItem value="oldest">Oldest first</MenuItem>
              <MenuItem value="name">Name (A-Z)</MenuItem>
              <MenuItem value="language">Language (A-Z)</MenuItem>
              <MenuItem value="compliance">Conformance (compliant first)</MenuItem>
            </Select>
          </Box>
          <Button data-testid="add-snippet" ref={popoverRef} variant="contained" disableRipple sx={{boxShadow: 0}}
                  onClick={() => setPopoverMenuOpened(true)}>
            <Add/>
            Add Snippet
          </Button>
        </Box>
        <Table size="medium" sx={{borderSpacing: "0 10px", borderCollapse: "separate"}}>
          <TableHead>
            <TableRow sx={{fontWeight: 'bold'}}>
              <StyledTableCell sx={{fontWeight: "bold"}}>Name</StyledTableCell>
              <StyledTableCell sx={{fontWeight: "bold"}}>Language</StyledTableCell>
              <StyledTableCell sx={{fontWeight: "bold"}}>Author</StyledTableCell>
              <StyledTableCell sx={{fontWeight: "bold"}}>Conformance</StyledTableCell>
            </TableRow>
          </TableHead>
          <TableBody>{
            loading ? (
                <>
                  {Array.from({length: 10}).map((_, index) => (
                      <LoadingSnippetRow key={index}/>
                  ))}
                </>
            ) : (
                <>
                  {
                      snippets && snippets.map((snippet) => (
                          <SnippetRow data-testid={"snippet-row"} data-snippet-id={snippet.id}
                                      onClick={() => handleClickSnippet(snippet.id)} key={snippet.id} snippet={snippet}/>
                      ))
                  }
                </>
            )
          }
          </TableBody>
          <TablePagination count={count} page={page} rowsPerPage={pageSize}
                           onPageChange={(_, page) => handleGoToPage(page)}
                           onRowsPerPageChange={e => handleChangePageSize(Number(e.target.value))}/>
        </Table>
        {addModalOpened && <AddSnippetModal defaultSnippet={snippet} open={addModalOpened}
                         onClose={() => {setAddModalOpened(false); setSnippet(undefined)}}/>}
        <Menu anchorEl={popoverRef.current} open={popoverMenuOpened} onClick={handleClickMenu}>
          <MenuItem onClick={() => setAddModalOpened(true)}>Create snippet</MenuItem>
          <MenuItem onClick={() => inputRef?.current?.click()}>Load snippet from file</MenuItem>
        </Menu>
        <input hidden type={"file"} ref={inputRef} multiple={false} data-testid={"upload-file-input"}
               onChange={e => handleLoadSnippet(e?.target)}/>
      </>
  )
}


export const StyledTableCell = styled(TableCell)`
    border: 0;
    align-items: center;
`
