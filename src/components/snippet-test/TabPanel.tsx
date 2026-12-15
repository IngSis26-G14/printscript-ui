import {useState} from "react";
import {TestCase} from "../../types/TestCase.ts";
import {Autocomplete, Box, Button, Chip, TextField, Typography} from "@mui/material";
import {BugReport, Delete, Save} from "@mui/icons-material";
import type {useSnippetExecution} from "../../hooks/useSnippetExecution.ts";

type TabPanelProps = {
    execution: ReturnType<typeof useSnippetExecution>;
    index: number;
    value: number;
    test?: TestCase;
    setTestCase: (test: Partial<TestCase>) => void;
    removeTestCase?: (testIndex: string) => void;
    /** READ permission: the test can be run but not changed. */
    readOnly?: boolean;
}

const sameValues = (a: readonly string[] = [], b: readonly string[] = []) =>
    a.length === b.length && a.every((value, i) => value === b[i])

export const TabPanel = ({execution, value, index, test: initialTest, setTestCase, removeTestCase, readOnly = false}: TabPanelProps) => {
    const [testData, setTestData] = useState<Partial<TestCase> | undefined>(initialTest);

    const activeTest = !!initialTest && execution.testId === initialTest.id;
    const result = activeTest ? execution.result : null;
    const locked = readOnly || execution.busy;

    // Edits not saved yet: running now would test the stored version, so ask to save first
    const hasUnsavedChanges = !!initialTest && (
        (testData?.name ?? '') !== initialTest.name ||
        !sameValues(testData?.input, initialTest.input) ||
        !sameValues(testData?.output, initialTest.output)
    )
    const testDisabledReason = !testData?.id ? "Save the test first"
        : hasUnsavedChanges ? "Save your changes before running the test" : undefined


    return (
        <div
            role="tabpanel"
            hidden={value !== index}
            id={`vertical-tabpanel-${index}`}
            aria-labelledby={`vertical-tab-${index}`}
            style={{width: '100%', height: '100%'}}
        >
            {value === index && (
                <Box sx={{px: 3}} display="flex" flexDirection="column" gap={2}>
                    <Box display="flex" flexDirection="column" gap={1}>
                        <Typography fontWeight="bold">Name</Typography>
                        <TextField size="small" value={testData?.name ?? ''} disabled={locked}
                                   onChange={(e) => setTestData({...testData, name: e.target.value})}/>
                    </Box>
                    <Box display="flex" flexDirection="column" gap={1}>
                        <Typography fontWeight="bold">Input</Typography>
                        <Autocomplete
                            multiple
                            size="small"
                            id="tags-filled"
                            freeSolo
                            autoSelect
                            disabled={locked}
                            value={testData?.input ?? []}
                            onChange={(_, value) => setTestData({...testData, input: value})}
                            renderTags={(value: readonly string[], getTagProps) =>
                                value.map((option: string, index: number) => (
                                    <Chip variant="outlined" label={option} {...getTagProps({index})} />
                                ))
                            }
                            renderInput={(params) => (
                                <TextField
                                    {...params}
                                    helperText={readOnly ? undefined : "One value per line, in order. Press Enter after each one"}
                                />
                            )}
                            options={[]}
                        />
                    </Box>
                    <Box display="flex" flexDirection="column" gap={1}>
                        <Typography fontWeight="bold">Output</Typography>
                        <Autocomplete
                            multiple
                            size="small"
                            id="tags-filled"
                            freeSolo
                            autoSelect
                            disabled={locked}
                            value={testData?.output ?? []}
                            onChange={(_, value) => setTestData({...testData, output: value})}
                            renderTags={(value: readonly string[], getTagProps) =>
                                value.map((option: string, index: number) => (
                                    <Chip variant="outlined" label={option} {...getTagProps({index})} />
                                ))
                            }
                            renderInput={(params) => (
                                <TextField
                                    {...params}
                                    helperText={readOnly ? undefined : "One value per line, in order. Press Enter after each one"}
                                />
                            )}
                            options={[]}
                        />
                    </Box>
                    <Box display="flex" flexDirection="row" gap={1}>
                        {
                            (testData?.id && removeTestCase && !readOnly) && (
                            <Button disabled={execution.busy} onClick={() => removeTestCase(testData?.id ?? "")} variant={"outlined"} color={"error"}
                                    startIcon={<Delete/>}>
                                Remove
                            </Button>)
                        }
                        {!readOnly && (
                            <Button disabled={execution.busy || !testData?.name || (!!initialTest && !hasUnsavedChanges)}
                                    onClick={() => setTestCase(testData ?? {})} variant={"outlined"} startIcon={<Save/>}>
                                Save
                            </Button>
                        )}
                        <span title={testDisabledReason}>
                            <Button disabled={execution.busy || !!testDisabledReason}
                                    onClick={() => { if (testData?.id) void execution.start(testData.id) }} variant={"contained"} startIcon={<BugReport/>}
                                    disableElevation>
                                Test
                            </Button>
                        </span>
                        {activeTest && execution.busy && <Button color="error" variant="outlined"
                            disabled={execution.phase === 'cancelling'} onClick={execution.cancel}>Stop</Button>}
                        {result && <Chip label={result.status === 'passed' ? 'Pass' : 'Fail'}
                            color={result.status === 'passed' ? 'success' : 'error'}/>}
                    </Box>
                    {activeTest && <Box display="flex" flexDirection="column" gap={1}>
                        <Typography role="status">{execution.phase.replace('_', ' ')}{execution.message ? `: ${execution.message}` : ''}</Typography>
                        <Typography fontWeight="bold">Progressive output</Typography>
                        <Box component="pre" role="log" aria-label="Test execution output" aria-live="polite"
                            sx={{m: 0, p: 1, bgcolor: 'black', color: 'white', minHeight: 60, maxHeight: 160,
                                overflow: 'auto', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere'}}>{execution.output.join('\n')}</Box>
                        {result && <>
                            <Typography variant="body2">Expected: {JSON.stringify(result.expectedOutput)}</Typography>
                            <Typography variant="body2">Actual: {JSON.stringify(result.actualOutput)}</Typography>
                            <Typography variant="caption">Duration: {result.durationMs} ms · Log ID: {result.logId}</Typography>
                            {result.errors.map((error, i) => <Typography key={i} color="error" variant="body2">{error}</Typography>)}
                        </>}
                    </Box>}
                </Box>
            )}
        </div>
    );
}