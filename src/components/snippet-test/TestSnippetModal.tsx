import {Box,  Divider, IconButton, Tab, Tabs, Typography} from "@mui/material";
import {ModalWrapper} from "../common/ModalWrapper.tsx";
import {SyntheticEvent, useEffect, useState} from "react";
import {AddRounded} from "@mui/icons-material";
import {useGetTestCases, usePostTestCase, useRemoveTestCase} from "../../utils/queries.tsx";
import {useSnippetExecution} from "../../hooks/useSnippetExecution.ts";
import {TabPanel} from "./TabPanel.tsx";
import {queryClient} from "../../App.tsx";

type TestSnippetModalProps = {
    snippetId: string
    open: boolean
    onClose: () => void
    /** READ permission: tests can be run but not created, changed or removed. */
    readOnly?: boolean
}

export const TestSnippetModal = ({snippetId, open, onClose, readOnly = false}: TestSnippetModalProps) => {
    const [value, setValue] = useState(0);
    const execution = useSnippetExecution(snippetId);
    // Remounting the "new test" panel clears its form after it is saved
    const [newTestKey, setNewTestKey] = useState(0);
    // Id of a just-created test to select once the refreshed list contains it
    const [selectTestId, setSelectTestId] = useState<string | undefined>();

    const refreshTestCases = () => queryClient.invalidateQueries(['testCases', snippetId])
    const {data: testCases} = useGetTestCases(snippetId);
    const {mutateAsync: postTestCase} = usePostTestCase(snippetId, {onSuccess: refreshTestCases});
    const {mutateAsync: removeTestCase} = useRemoveTestCase(snippetId, {onSuccess: refreshTestCases});

    // The backend does not guarantee an order, so find the new test by id
    useEffect(() => {
        const index = testCases?.findIndex((testCase) => testCase.id === selectTestId) ?? -1
        if (selectTestId && index >= 0) {
            setValue(index)
            setSelectTestId(undefined)
        }
    }, [testCases, selectTestId]);

    const handleChange = (_: SyntheticEvent, newValue: number) => {
        if (!execution.busy) setValue(newValue);
    };

    return (
        <ModalWrapper open={open} onClose={onClose}>
            <Typography variant={"h5"}>Test snippet</Typography>
            <Divider/>
            <Box mt={2} display="flex">
                <Tabs
                    orientation="vertical"
                    variant="scrollable"
                    value={value}
                    onChange={handleChange}
                    aria-label="Vertical tabs example"
                    sx={{borderRight: 1, borderColor: 'divider'}}
                >
                    {testCases?.map((testCase) => (
                        <Tab key={testCase.id} label={testCase.name} disabled={execution.busy}/>
                    ))}
                    {!readOnly && (
                        <IconButton disabled={execution.busy} disableRipple onClick={() => setValue((testCases?.length ?? 0) + 1)}>
                            <AddRounded />
                        </IconButton>
                    )}
                </Tabs>
                {readOnly && testCases?.length === 0 && (
                    <Typography sx={{px: 3}} color="text.secondary">This snippet has no tests yet.</Typography>
                )}
                {testCases?.map((testCase, index) => (
                    <TabPanel key={testCase.id} execution={execution} index={index} value={value} test={testCase}
                              setTestCase={(tc) => postTestCase(tc)}
                              removeTestCase={(i) => removeTestCase(i)}
                              readOnly={readOnly}
                    />
                ))}
                {!readOnly && <TabPanel key={`new-${newTestKey}`} execution={execution} index={(testCases?.length ?? 0) + 1} value={value}
                          setTestCase={(tc) => postTestCase(tc).then((saved) => {
                              // Clear the "new test" form and open the saved test in its own tab
                              setNewTestKey((key) => key + 1)
                              setSelectTestId(saved.id)
                          })}
                />}
            </Box>
        </ModalWrapper>
    )
}
