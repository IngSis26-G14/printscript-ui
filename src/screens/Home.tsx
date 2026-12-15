import {withNavbar} from "../components/navbar/withNavbar.tsx";
import {SnippetTable} from "../components/snippet-table/SnippetTable.tsx";
import {useParams} from "react-router-dom";
import {useEffect, useState} from "react";
import {SnippetDetail} from "./SnippetDetail.tsx";
import {Drawer} from "@mui/material";
import {useGetSnippets} from "../utils/queries.tsx";
import {usePaginationContext} from "../contexts/paginationContext.tsx";
import useDebounce from "../hooks/useDebounce.ts";
import {SnippetFilters} from "../utils/snippet.ts";

const HomeScreen = () => {
  const {id: paramsId} = useParams<{ id: string }>();
  const [searchTerm, setSearchTerm] = useState('');
  const [snippetName, setSnippetName] = useState('');
  const [snippetId, setSnippetId] = useState<string | null>(null)
  // Scope, compliance and sort (the name comes from the debounced search box)
  const [filters, setFilters] = useState<Omit<SnippetFilters, 'name'>>({scope: 'all', compliance: 'all', sort: 'newest'})
  const {page, page_size, count, handleChangeCount, handleGoToPage} = usePaginationContext()
  const {data, isLoading} = useGetSnippets(page, page_size, {...filters, name: snippetName})

  const handleChangeFilters = (newFilters: Omit<SnippetFilters, 'name'>) => {
    setFilters(newFilters)
    handleGoToPage(0)
  }

  useEffect(() => {
    if (data && data.count != count) {
      handleChangeCount(data.count)
    }
  }, [count, data, handleChangeCount]);


  useEffect(() => {
    if (paramsId) {
      setSnippetId(paramsId);
    }
  }, [paramsId]);

  const handleCloseModal = () => setSnippetId(null)

  // DeBounce Function
  // A new search starts from the first page: the current one may not exist in the new results
  useDebounce(() => {
        if (searchTerm === snippetName) return
        setSnippetName(searchTerm);
        handleGoToPage(0)
      }, [searchTerm], 800
  );

  const handleSearchSnippet = (snippetName: string) => {
    setSearchTerm(snippetName);
  };

  return (
      <>
        <SnippetTable loading={isLoading} handleClickSnippet={setSnippetId} snippets={data?.snippets}
                      handleSearchSnippet={handleSearchSnippet}
                      filters={filters} onChangeFilters={handleChangeFilters}/>
        <Drawer open={!!snippetId} anchor={"right"} onClose={handleCloseModal}>
          {snippetId && <SnippetDetail key={snippetId} handleCloseModal={handleCloseModal} id={snippetId}/>}
        </Drawer>
      </>
  )
}

export default withNavbar(HomeScreen);

