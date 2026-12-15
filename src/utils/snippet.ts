import {Pagination} from "./pagination.ts";
import {FileType} from "../types/FileType.ts";

export type ComplianceEnum =
    'pending' |
    'failed' |
    'not-compliant' |
    'compliant'


export type CreateSnippet = {
  name: string;
  content: string;
  language: string;
  extension: string;
}

export type CreateSnippetWithLang = CreateSnippet & { language: string }

/** Partial update: only the fields present change. */
export type UpdateSnippet = {
  content?: string
  name?: string
  /** An empty string clears it. */
  description?: string
}

/** List order. `compliance` shows valid snippets first, then pending, then invalid. */
export type SnippetSort = 'newest' | 'oldest' | 'name' | 'compliance'

/** original: the saved code. formatted: the stored result of formatting it with the owner's rules. */
export type DownloadVariant = 'original' | 'formatted'

export type SnippetFilters = {
  name?: string
  /** all: owned and shared with me */
  scope?: 'all' | 'owned' | 'shared'
  compliance?: 'all' | 'valid' | 'invalid' | 'pending'
  sort?: SnippetSort
}

export type Snippet = CreateSnippet & {
  id: string
} & SnippetStatus

/** What the current user may do with a snippet. SnippetService validates it on every request. */
export type SnippetPermission = 'OWNER' | 'WRITE' | 'READ'

type SnippetStatus = {
  compliance: ComplianceEnum;
  author: string;
  description?: string;
  /** PrintScript version the snippet was created with (e.g. "1.0", "1.1"). */
  version?: string;
  /** Only present when the snippet is fetched by id (the list endpoint does not include it). */
  permission?: SnippetPermission;
}

/** Edit the code and the tests: OWNER or WRITE. Unknown permission → allowed (the backend decides). */
export const canEditSnippet = (snippet?: Snippet) => snippet?.permission !== 'READ'

/** Share and delete: OWNER only. */
export const isSnippetOwner = (snippet?: Snippet) => !snippet?.permission || snippet.permission === 'OWNER'
export type PaginatedSnippets = Pagination & {
  snippets: Snippet[]
}

export const getFileLanguage = (fileTypes: FileType[], fileExt?: string) => {
  return fileExt && fileTypes?.find(x => x.extension == fileExt)
}