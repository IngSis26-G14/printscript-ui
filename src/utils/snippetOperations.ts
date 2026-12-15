import { CreationReceipt, CreateSnippet, PaginatedSnippets, Snippet, UpdateSnippet, SnippetFilters } from './snippet'
import {PaginatedUsers} from "./users.ts";
import {TestCase} from "../types/TestCase.ts";
import {TestCaseResult} from "./queries.tsx";
import {FileType} from "../types/FileType.ts";
import {Rule} from "../types/Rule.ts";

export interface SnippetOperations {
  listSnippetDescriptors(page: number, pageSize: number, filters?: SnippetFilters): Promise<PaginatedSnippets>

  createSnippet(createSnippet: CreateSnippet): Promise<CreationReceipt>

  getSnippetById(id: string): Promise<Snippet | undefined>

  updateSnippetById(id: string, updateSnippet: UpdateSnippet): Promise<Snippet>

  getUserFriends(name?: string,page?: number,pageSize?: number): Promise<PaginatedUsers>

  shareSnippet(snippetId: string,userId: string): Promise<Snippet>

  getFormatRules(): Promise<Rule[]>

  getLintingRules(): Promise<Rule[]>

  getTestCases(snippetId: string): Promise<TestCase[]>

  /** Formats with the rules of the given PrintScript version (the backend default when omitted). */
  formatSnippet(snippet: string, version?: string): Promise<string>

  /** The stored formatted version of a snippet (with its owner's format rules), to download. */
  getFormattedSnippet(snippetId: string): Promise<string>

  postTestCase(snippetId: string, testCase: Partial<TestCase>): Promise<TestCase>

  removeTestCase(snippetId: string, id: string): Promise<string>

  deleteSnippet(id: string): Promise<string>

  /** Runs a stored test as it is saved. Readers can run tests; only OWNER/WRITE can change them. */
  testSnippet(snippetId: string, testId: string): Promise<TestCaseResult>

  getFileTypes(): Promise<FileType[]>

  modifyFormatRule(newRules: Rule[]): Promise<Rule[]>

  modifyLintingRule(newRules: Rule[]): Promise<Rule[]>
}
