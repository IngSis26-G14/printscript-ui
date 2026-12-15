import type {Pagination} from "./pagination.ts";
import type {FileType} from "../types/FileType.ts";

export type ComplianceEnum =
    'pending' |
    'failed' |
    'not-compliant' |
    'compliant'


export type CreationReceipt = {id: string; status?: 'PENDING_REGISTRATION'}

export function creationReceipt(status: number, body: unknown): CreationReceipt {
  if (!body || typeof body !== 'object' || !('id' in body) || typeof body.id !== 'string' || !body.id) {
    throw new Error('The server returned no snippet ID')
  }
  if (status === 201) return {id: body.id}
  if (status === 202 && 'status' in body && body.status === 'PENDING_REGISTRATION') {
    return {id: body.id, status: body.status}
  }
  throw new Error('Unexpected snippet creation response')
}

export type CreateSnippet = {
  name: string;
  description?: string;
  version?: string;
  content: string;
  language: string;
  extension: string;
}

export const DEFAULT_PRINTSCRIPT_VERSION = '1.1'
export const PRINTSCRIPT_VERSIONS = ['1.0', DEFAULT_PRINTSCRIPT_VERSION]

export function creationPayload(snippet: CreateSnippet) {
  return {
    name: snippet.name,
    description: snippet.description?.trim() ?? '',
    code: snippet.content,
    languageName: snippet.language,
    version: snippet.version ?? DEFAULT_PRINTSCRIPT_VERSION,
  }
}

export type CreateSnippetWithLang = CreateSnippet & { language: string }

/** Partial update: only the fields present change. */
export type UpdateSnippet = {
  content?: string
  name?: string
  version?: string
  /** An empty string clears it. */
  description?: string
}

/** List order. `compliance` shows valid snippets first, then pending, then invalid. */
export type SnippetSort = 'newest' | 'oldest' | 'name' | 'language' | 'compliance'

export type SnippetFilters = {
  name?: string
  /** all: owned and shared with me */
  language?: string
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
  /** Only present when the snippet is fetched by id (the list endpoint does not include it). */
  permission?: SnippetPermission;
  lastEngineValidation?: {engineVersion: string; valid: boolean} | null;
}

/** Edit the code and the tests: OWNER or WRITE. Hide controls until permissions are known. */
export const canEditSnippet = (snippet?: Snippet) => snippet?.permission === 'OWNER' || snippet?.permission === 'WRITE'

/** Share and delete: OWNER only. */
export const isSnippetOwner = (snippet?: Snippet) => snippet?.permission === 'OWNER'
export type PaginatedSnippets = Pagination & {
  snippets: Snippet[]
}

export const getFileLanguage = (fileTypes: FileType[], fileExt?: string) => {
  return fileExt && fileTypes?.find(x => x.extension == fileExt)
}
