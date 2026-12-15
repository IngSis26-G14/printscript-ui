import axios, {AxiosError, AxiosInstance} from 'axios'
import autoBind from 'auto-bind'
import {SnippetOperations} from './snippetOperations'
import {creationPayload, creationReceipt, CreationReceipt, ComplianceEnum, CreateSnippet, PaginatedSnippets, Snippet, SnippetFilters, SnippetPermission, SnippetSort, UpdateSnippet} from './snippet'
import {PaginatedUsers} from './users.ts'
import {TestCase} from '../types/TestCase.ts'
import {TestCaseResult} from './queries.tsx'
import {FileType} from '../types/FileType.ts'
import {Rule} from '../types/Rule.ts'
import {BACKEND_URL} from './constants.ts'

// ---- SnippetService response shapes --------------------------------------------------------

type SnippetSummaryResponse = {
  id: string
  name: string
  description?: string | null
  language: string
  extension: string
  version: string
  author: string
  lastEngineValidation?: Snippet['lastEngineValidation']
  compliance: string
}

type SnippetDetailResponse = SnippetSummaryResponse & {
  content: string
  permission: string
}

type PaginatedSnippetsResponse = {
  page: number
  pageSize: number
  count: number
  snippets: SnippetSummaryResponse[]
}

type FoundUsersResponse = {
  totalCount: number
  users: { id: string, email?: string | null, name?: string | null }[]
}

type TestResponse = { id: string, name: string, input: string[], output: string[] }

type TestRunResponse = { status: string }

// Validation errors come as {rule, message, location: "Línea X, Columna Y"}; analysis results as {line, column}
type BackendError = { message?: string, line?: number, column?: number, rule?: string, location?: string | null }

type FormatResponse = { success: boolean, formattedCode?: string | null, errors: BackendError[] }

// ---- Translation helpers -------------------------------------------------------------------

const toCompliance = (status: string): ComplianceEnum => {
  switch (status?.toLowerCase()) {
    case 'valid':
      return 'compliant'
    case 'invalid':
      return 'not-compliant'
    case 'pending':
      return 'pending'
    default:
      return 'failed'
  }
}

const toPermission = (permission?: string): SnippetPermission | undefined => {
  const value = permission?.toUpperCase()
  return value === 'OWNER' || value === 'WRITE' || value === 'READ' ? value : undefined
}

const SORT_PARAMS: Record<SnippetSort, { sortBy: string, direction: 'asc' | 'desc' }> = {
  newest: {sortBy: 'createdAt', direction: 'desc'},
  oldest: {sortBy: 'createdAt', direction: 'asc'},
  name: {sortBy: 'name', direction: 'asc'},
  language: {sortBy: 'language', direction: 'asc'},
  compliance: {sortBy: 'compliance', direction: 'asc'},
}

const toSnippet = (response: SnippetSummaryResponse & { permission?: string }, content = ''): Snippet => ({
  id: response.id,
  name: response.name,
  description: response.description ?? undefined,
  content,
  language: response.language,
  extension: response.extension,
  compliance: toCompliance(response.compliance),
  author: response.author,
  version: response.version,
  lastEngineValidation: response.lastEngineValidation,
  permission: toPermission(response.permission),
})

const toTestCase = (response: TestResponse): TestCase => ({
  id: response.id,
  name: response.name,
  input: response.input,
  output: response.output,
})

const describeError = (error: BackendError): string => {
  const position = error.location
      ? ` (${error.location})`
      : error.line != null ? ` (line ${error.line}, column ${error.column ?? '?'})` : ''
  const rule = error.rule ? ` [${error.rule}]` : ''
  return `${error.message ?? 'Error'}${position}${rule}`
}

/**
 * Error thrown by every SnippetService call: a readable message for the snackbar, plus the HTTP
 * status (undefined for network errors) so callers can react to 404, 403...
 */
export class ApiError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message)
    this.name = 'ApiError'
  }
}

const DEFAULT_MESSAGES: Record<number, string> = {
  400: 'The request is not valid',
  401: 'Your session expired, log in again',
  403: 'You do not have permission to do that',
  404: 'Not found',
  409: 'The operation conflicts with the current state',
}

/** Turns a SnippetService error into an ApiError with a readable message (rule, line and column). */
const toApiError = (error: AxiosError): ApiError => {
  const status = error.response?.status
  const data = error.response?.data as Record<string, unknown> | undefined
  const details = (data?.errors ?? data?.violations) as BackendError[] | undefined
  if (Array.isArray(details) && details.length > 0) {
    const summary = typeof data?.message === 'string' ? `${data.message}: ` : ''
    return new ApiError(summary + details.map(describeError).join('\n'), status)
  }
  // Spring's default error body has "error" (e.g. "Forbidden"); prefer the specific "message"/"detail"
  const message = (data?.message ?? data?.detail) as string | undefined
  if (message) return new ApiError(message, status)
  const fallback = status != null ? DEFAULT_MESSAGES[status] : undefined
  return new ApiError(fallback ?? (data?.error as string | undefined) ?? error.message, status)
}

/**
 * SnippetOperations backed by SnippetService. Every request carries the Auth0 access token.
 * Adapts the backend contract to the shapes the UI components expect.
 */
export class SnippetServiceOperations implements SnippetOperations {
  private readonly client: AxiosInstance

  constructor(getAccessToken: () => Promise<string>, baseURL: string = BACKEND_URL) {
    autoBind(this)
    this.client = axios.create({baseURL})
    this.client.interceptors.request.use(async (config) => {
      config.headers.Authorization = `Bearer ${await getAccessToken()}`
      return config
    })
    this.client.interceptors.response.use(
        (response) => response,
        (error: AxiosError) => Promise.reject(toApiError(error)),
    )
  }

  // ---- Snippets ----------------------------------------------------------------------------

  async listSnippetDescriptors(page: number, pageSize: number, filters: SnippetFilters = {}): Promise<PaginatedSnippets> {
    const {data} = await this.client.get<PaginatedSnippetsResponse>('/snippets', {
      params: {
        page,
        pageSize,
        name: filters.name || undefined,
        language: filters.language || undefined,
        scope: filters.scope ?? 'all',
        compliance: filters.compliance ?? 'all',
        ...SORT_PARAMS[filters.sort ?? 'newest'],
      },
    })
    return {
      page: data.page,
      page_size: data.pageSize,
      count: data.count,
      snippets: data.snippets.map((snippet) => toSnippet(snippet)),
    }
  }

  async createSnippet(createSnippet: CreateSnippet): Promise<CreationReceipt> {
    const {data, status} = await this.client.post<unknown>('/snippets', creationPayload(createSnippet))
    return creationReceipt(status, data)
  }

  async getLintStatus(id: string) {
    const {data} = await this.client.get<{
      snippetId: string, status: 'valid' | 'invalid' | 'pending', errors: BackendError[]
    }>(`/snippets/${id}/lint`)
    if (data.snippetId !== id) throw new Error('Unexpected lint result')
    return {status: data.status, diagnostics: data.errors.map(describeError)}
  }

  async getSnippetById(id: string): Promise<Snippet | undefined> {
    try {
      const {data} = await this.client.get<SnippetDetailResponse>(`/snippets/${id}`)
      return toSnippet(data, data.content)
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return undefined
      throw error
    }
  }

  /** Omitted fields keep their saved values. */
  async updateSnippetById(id: string, updateSnippet: UpdateSnippet): Promise<Snippet> {
    await this.client.put(`/snippets/${id}`, {
      content: updateSnippet.content,
      name: updateSnippet.name,
      description: updateSnippet.description,
      version: updateSnippet.version,
    })
    return this.requireSnippet(id)
  }

  async deleteSnippet(id: string): Promise<string> {
    await this.client.delete(`/snippets/${id}`)
    return id
  }

  // ---- Sharing -----------------------------------------------------------------------------

  /**
   * The UI pages users from 1; SnippetService from 0. SnippetService shares by email, so the
   * returned user id is the email (it is only used to share).
   */
  async getUserFriends(name: string = '', page: number = 1, pageSize: number = 10): Promise<PaginatedUsers> {
    const {data} = await this.client.get<FoundUsersResponse>('/users', {
      params: {email: name, page: Math.max(page - 1, 0), pageSize},
    })
    return {
      page,
      page_size: pageSize,
      count: data.totalCount,
      users: data.users
          .filter((user) => user.email)
          .map((user) => ({id: user.email as string, name: user.name ? `${user.name} (${user.email})` : user.email as string})),
    }
  }

  async listSharedUsers(snippetId: string) {
    const {data} = await this.client.get<Array<{
      userId: string, email: string | null, name: string | null, permission: string
    }>>(`/snippets/${snippetId}/users`)
    return data.filter(user => user.permission !== 'OWNER')
  }

  async revokeAccess(snippetId: string, userId: string) {
    await this.client.delete(`/snippets/${snippetId}/users/${encodeURIComponent(userId)}`)
  }

  async shareSnippet(snippetId: string, userEmail: string): Promise<Snippet> {
    await this.client.post(`/snippets/${snippetId}/share`, {targetUserEmail: userEmail})
    return this.requireSnippet(snippetId)
  }

  // ---- Rules and formatting ----------------------------------------------------------------

  async getFormatRules(): Promise<Rule[]> {
    const {data} = await this.client.get<Rule[]>('/config/format/rules')
    return data
  }

  async getLintingRules(): Promise<Rule[]> {
    const {data} = await this.client.get<Rule[]>('/config/lint/rules')
    return data
  }

  async modifyFormatRule(newRules: Rule[]): Promise<Rule[]> {
    const {data} = await this.client.put<Rule[]>('/config/format/rules', newRules)
    return data
  }

  async modifyLintingRule(newRules: Rule[]): Promise<Rule[]> {
    const {data} = await this.client.put<Rule[]>('/config/lint/rules', newRules)
    return data
  }

  /** Formats the editor content (possibly unsaved) with the user's rules and the snippet's version. */
  async formatSnippet(snippetContent: string, version?: string): Promise<string> {
    const {data} = await this.client.post<FormatResponse>('/format', {content: snippetContent, version})
    if (!data.success || data.formattedCode == null) {
      throw new Error(data.errors.map(describeError).join('\n') || 'Could not format the snippet')
    }
    return data.formattedCode
  }

  /**
   * Downloads the stored formatted version. If the snippet was never formatted (404) and the user
   * is the owner, formats it now with the owner's rules (which also stores it).
   */
  async getFormattedSnippet(snippetId: string): Promise<string> {
    try {
      const {data} = await this.client.get<string>(`/snippets/${snippetId}/download`, {
        params: {variant: 'formatted'},
        responseType: 'text',
      })
      return data
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 404) throw error
    }
    try {
      const {data} = await this.client.post<FormatResponse>(`/snippets/${snippetId}/format`)
      if (!data.success || data.formattedCode == null) {
        throw new Error(data.errors.map(describeError).join('\n') || 'Could not format the snippet')
      }
      return data.formattedCode
    } catch (error) {
      if (error instanceof ApiError && error.status === 403) {
        throw new ApiError('The owner has not formatted this snippet yet', 404)
      }
      throw error
    }
  }

  async getFileTypes(): Promise<FileType[]> {
    const {data} = await this.client.get<FileType[]>('/file-types')
    return data
  }

  // ---- Test cases --------------------------------------------------------------------------

  async getTestCases(snippetId: string): Promise<TestCase[]> {
    const {data} = await this.client.get<TestResponse[]>(`/snippets/${snippetId}/tests`)
    return data.map(toTestCase)
  }

  /** Creates the test, or updates it when it already has an id. */
  async postTestCase(snippetId: string, testCase: Partial<TestCase>): Promise<TestCase> {
    const body = {name: testCase.name ?? '', input: testCase.input ?? [], output: testCase.output ?? []}
    const {data} = testCase.id
        ? await this.client.put<TestResponse>(`/snippets/${snippetId}/tests/${testCase.id}`, body)
        : await this.client.post<TestResponse>(`/snippets/${snippetId}/tests`, body)
    return toTestCase(data)
  }

  async removeTestCase(snippetId: string, id: string): Promise<string> {
    await this.client.delete(`/snippets/${snippetId}/tests/${id}`)
    return id
  }

  /**
   * Runs the stored test. It does not save anything first: users with READ permission may run
   * tests but not change them, and an owner saves edits explicitly before running.
   */
  async testSnippet(snippetId: string, testId: string): Promise<TestCaseResult> {
    const {data} = await this.client.post<TestRunResponse>(`/snippets/${snippetId}/tests/${testId}/execute`)
    return data.status?.toLowerCase() === 'passed' ? 'success' : 'fail'
  }

  private async requireSnippet(id: string): Promise<Snippet> {
    const snippet = await this.getSnippetById(id)
    if (!snippet) throw new Error(`Snippet ${id} not found`)
    return snippet
  }
}
